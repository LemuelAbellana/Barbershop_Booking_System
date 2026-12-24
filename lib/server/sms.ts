import { and, asc, desc, eq, inArray, lt, ne, or, sql } from "drizzle-orm";
import { z } from "zod";

import type { DataSource } from "@/lib/data/source";
import { toShopTime } from "@/lib/format";
import { type Ctx, notFound, parse, toMessage } from "./context";
import * as t from "./db/schema";
import { dropStaleOffers } from "./waitlist";

type Methods = Pick<DataSource, "listMessages" | "retryMessage">;
type Row = typeof t.messages.$inferSelect;

const PROVIDER_URL = "https://api.semaphore.co/api/v4/messages";
const TIMEOUT_MS = 10_000;
const BATCH = 10;
const MAX_ATTEMPTS = 3;
const RETRY_AFTER_MS = 60_000;
const STUCK_AFTER_MS = 10 * 60_000;

let hasWarned = false;

/** The key when texts really go out. Without SITE_URL their links would point to localhost, so then they don't. */
function liveKey(): string | null {
  const key = process.env.SEMAPHORE_API_KEY;
  if (!key) return null;
  if (process.env.SITE_URL) return key;
  if (!hasWarned)
    console.warn(
      "SITE_URL is not set, so texts are only recorded and not sent.",
    );
  hasWarned = true;
  return null;
}

/** A freed time is no reason to wake someone up: those texts wait until morning. */
const isWaitlistHour = (now: Date) => {
  const time = toShopTime(now);
  return time >= "08:00" && time < "21:00";
};

const replySchema = z.tuple(
  [
    z.object({
      message_id: z.union([z.number(), z.string()]),
      status: z.string(),
    }),
  ],
  z.unknown(),
);

type Outcome =
  { sent: true } | { sent: false; error: string; canRetry: boolean };

const isCutOff = (error: unknown) =>
  error instanceof Error &&
  (error.name === "TimeoutError" ||
    (error.cause instanceof Error &&
      "code" in error.cause &&
      (error.cause.code === "ECONNRESET" ||
        error.cause.code === "UND_ERR_SOCKET")));

/** Reasons are shown to the owner. They never contain the key, the number or the provider's own words. */
async function send(key: string, message: Row): Promise<Outcome> {
  const sender = process.env.SEMAPHORE_SENDER_NAME;
  try {
    const response = await fetch(PROVIDER_URL, {
      method: "POST",
      body: new URLSearchParams({
        apikey: key,
        number: message.phone,
        message: message.body,
        ...(sender ? { sendername: sender } : {}),
      }),
      // A redirect would hand the key and the number to another address.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const reply: unknown = await response.json().catch((error: unknown) => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
    const answer =
      response.status === 200 ? replySchema.safeParse(reply).data?.[0] : null;
    const isRefused = answer
      ? /^(failed|refunded)$/i.test(answer.status)
      : response.status >= 400 && response.status < 500;
    if (answer && !isRefused) return { sent: true };
    // Only a clear "no" is tried again by itself: after any other answer the text may already be paid for and sent.
    return isRefused
      ? {
          sent: false,
          error: `The text service refused it (code ${response.status}).`,
          canRetry: true,
        }
      : {
          sent: false,
          error: `The text service gave an unclear answer (code ${response.status}). The text may have gone out.`,
          canRetry: false,
        };
  } catch (error) {
    // Cut off after the request was on its way: sending again could text the client twice.
    if (isCutOff(error))
      return {
        sent: false,
        error: "The text service didn't answer. The text may have gone out.",
        canRetry: false,
      };
    return {
      sent: false,
      error: "Couldn't reach the text service.",
      canRetry: true,
    };
  }
}

/** Sends every queued text that is due. Safe to run from several places at once. */
export async function flushMessages({ db, now }: Ctx): Promise<void> {
  const startedAt = now().getTime();
  await db
    .update(t.messages)
    .set({
      status: "failed",
      error: "Sending was interrupted. The text may have gone out.",
      updatedAt: now(),
    })
    .where(
      and(
        eq(t.messages.status, "sending"),
        lt(t.messages.updatedAt, new Date(startedAt - STUCK_AFTER_MS)),
      ),
    );

  if (isWaitlistHour(now())) await dropStaleOffers(db, now());

  // A text that fails below gets a newer `updatedAt`, so this run never picks it up again.
  const isDue = and(
    eq(t.messages.status, "queued"),
    isWaitlistHour(now()) ? undefined : ne(t.messages.kind, "waitlist"),
    or(
      eq(t.messages.attempts, 0),
      lt(t.messages.updatedAt, new Date(startedAt - RETRY_AFTER_MS)),
    ),
  );
  for (;;) {
    // "skip locked": a run at the same moment takes the next rows instead of the same ones.
    const batch = db
      .select({ id: t.messages.id })
      .from(t.messages)
      .where(isDue)
      .orderBy(asc(t.messages.id))
      .limit(BATCH)
      .for("update", { skipLocked: true });
    const claimed = await db
      .update(t.messages)
      .set({
        status: "sending",
        attempts: sql`${t.messages.attempts} + 1`,
        updatedAt: now(),
      })
      .where(inArray(t.messages.id, batch))
      .returning();
    if (claimed.length === 0) return;

    await Promise.all(
      claimed.map(async (message) => {
        const key = liveKey();
        if (!key) {
          await db
            .update(t.messages)
            .set({ status: "recorded", updatedAt: now() })
            .where(eq(t.messages.id, message.id));
          return;
        }
        const outcome = await send(key, message);
        const willRetry =
          !outcome.sent && outcome.canRetry && message.attempts < MAX_ATTEMPTS;
        await db
          .update(t.messages)
          .set({
            status: outcome.sent ? "sent" : willRetry ? "queued" : "failed",
            error: outcome.sent ? null : outcome.error,
            updatedAt: now(),
          })
          .where(eq(t.messages.id, message.id));
      }),
    );
  }
}

export function messageMethods({ db, now }: Ctx): Methods {
  return {
    async listMessages() {
      const rows = await db
        .select()
        .from(t.messages)
        .orderBy(desc(t.messages.id))
        .limit(100);
      return { isLive: liveKey() !== null, messages: rows.map(toMessage) };
    },
    async retryMessage(id) {
      const [row] = await db
        .update(t.messages)
        .set({ status: "queued", attempts: 0, error: null, updatedAt: now() })
        .where(
          and(
            eq(t.messages.id, parse(z.int32(), id)),
            eq(t.messages.status, "failed"),
          ),
        )
        .returning({ id: t.messages.id });
      if (!row) throw notFound("failed text");
    },
  };
}
