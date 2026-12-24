import { revalidateTag } from "next/cache";
import { type NextRequest, after } from "next/server";

import type { ApiReply } from "@/lib/data";
import { ACCESS, type Method, isMethod } from "@/lib/data/methods";
import { BookingError, type BookingErrorCode } from "@/lib/data/source";
import { SESSION_COOKIE, isSession } from "@/lib/server/auth";
import { createServerSource, serverCtx } from "@/lib/server/data";
import { logError } from "@/lib/server/log";
import { clientIp, hit } from "@/lib/server/rateLimit";
import { flushMessages } from "@/lib/server/sms";

const MAX_BODY_BYTES = 20 * 1024;
const MAX_ARGS = 3;

const HOUR = 60 * 60_000;
/**
 * Tries per visitor address: [how many, in how long]. The owner has no limits. One address is often many people (the
 * shop's own Wi-Fi, a mobile carrier), so these only stop floods. Limits per phone number are in `lib/server/`.
 */
const LIMITS: Partial<Record<Method, [number, number]>> = {
  createBooking: [40, HOUR],
  joinWaitlist: [40, HOUR],
  joinQueue: [60, HOUR],
  rescheduleBooking: [40, HOUR],
  cancelBooking: [40, HOUR],
  getBooking: [300, 10 * 60_000],
};

/** The public pages keep these in a cache with the tag "shop". */
const CHANGES_SHOP: Method[] = [
  "saveService",
  "deleteService",
  "updateSettings",
  "addTimeOff",
  "removeTimeOff",
];

const STATUS: Record<BookingErrorCode, number> = {
  invalid: 400,
  "signed-out": 401,
  blocked: 403,
  "not-found": 404,
  "slot-taken": 409,
  "too-many": 429,
};

const reply = (body: ApiReply, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });
const refuse = (status: number, code: BookingErrorCode, message: string) =>
  reply({ error: { code, message } }, status);

/** True when a browser says the request comes from another website. */
function isCrossSite(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (origin === null) return false;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return !URL.canParse(origin) || new URL(origin).host !== host;
}

/** The arguments, or null when the body is too big or not a short JSON array. */
async function readArgs(request: Request): Promise<unknown[] | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  try {
    const text = Buffer.concat(chunks).toString();
    // Postgres can't store a null character, and no real form sends one.
    if (text.includes("\\u0000")) return null;
    const args: unknown = JSON.parse(text);
    return Array.isArray(args) && args.length <= MAX_ARGS ? args : null;
  } catch {
    return null;
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ method: string }> },
) {
  const { method } = await params;
  if (!isMethod(method))
    return refuse(404, "not-found", "We couldn't find that page.");
  if (isCrossSite(request.headers))
    return refuse(403, "invalid", "Open the shop's own website and try again.");
  const isOwner = isSession(
    request.cookies.get(SESSION_COOKIE)?.value,
    new Date(),
  );
  if (ACCESS[method] === "owner" && !isOwner)
    return refuse(401, "signed-out", "Sign in to do that.");
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.split(";")[0]?.trim().toLowerCase() !== "application/json")
    return refuse(415, "invalid", "Check your details and try again.");

  try {
    const args = await readArgs(request);
    if (!args)
      return refuse(400, "invalid", "Check your details and try again.");

    const ctx = serverCtx(isOwner);
    const limit = LIMITS[method];
    if (limit && !isOwner)
      await hit(
        ctx.db,
        ctx.now(),
        `${method}:${clientIp(request.headers)}`,
        ...limit,
      );

    // The arguments are still unchecked here: every method checks its own.
    const run = createServerSource(ctx)[method] as (
      ...args: unknown[]
    ) => Promise<unknown>;
    const data = await run(...args);

    if (CHANGES_SHOP.includes(method)) revalidateTag("shop", { expire: 0 });
    if (!/^(get|list|preview)/.test(method))
      after(() =>
        flushMessages(ctx).catch((error: unknown) =>
          logError("Sending texts", error),
        ),
      );
    return reply({ data: data ?? null });
  } catch (error) {
    if (error instanceof BookingError)
      return refuse(STATUS[error.code], error.code, error.message);
    logError(method, error);
    return refuse(
      500,
      "invalid",
      "Something went wrong on our side. Try again.",
    );
  }
}
