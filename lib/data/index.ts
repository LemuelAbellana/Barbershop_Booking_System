import { ACCESS } from "./methods";
import { BookingError, type BookingErrorCode, type DataSource } from "./source";

export { BookingError } from "./source";
export type { DataSource } from "./source";

/** What the API route answers. */
export type ApiReply =
  { data: unknown } | { error: { code: BookingErrorCode; message: string } };

const OFFLINE =
  "We couldn't reach the shop. Check your connection and try again.";

async function call(method: string, args: unknown[]): Promise<unknown> {
  let reply: ApiReply;
  try {
    const response = await fetch(`/api/data/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(args),
    });
    reply = (await response.json()) as ApiReply;
  } catch {
    throw new Error(OFFLINE);
  }
  if ("data" in reply) return reply.data;
  // A full page load on purpose: it also drops everything the signed-out owner had on screen.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (reply.error.code === "signed-out") window.location.assign("/login");
  throw new BookingError(reply.error.code, reply.error.message);
}

/**
 * The shop's data, for components in the browser: each method calls the API route, which runs lib/server.
 * Server components use `getServerData()` from lib/server instead.
 */
export const data = Object.fromEntries(
  Object.keys(ACCESS).map((method) => [
    method,
    (...args: unknown[]) => call(method, args),
  ]),
) as unknown as DataSource;
