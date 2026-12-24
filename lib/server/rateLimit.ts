import { lte, sql } from "drizzle-orm";

import { BookingError } from "@/lib/data/source";
import type { Db } from "./db/client";
import * as t from "./db/schema";

/** Counts one try for `key`. Throws once there are more than `limit` in the window. */
export async function hit(
  db: Db,
  now: Date,
  key: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const isOver = lte(t.rateLimits.resetAt, now);
  const [row] = await db
    .insert(t.rateLimits)
    .values({ key, count: 1, resetAt: new Date(now.getTime() + windowMs) })
    .onConflictDoUpdate({
      target: t.rateLimits.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${t.rateLimits.count} + 1 end`,
        resetAt: sql`case when ${isOver} then excluded.reset_at else ${t.rateLimits.resetAt} end`,
      },
    })
    .returning({ count: t.rateLimits.count });
  if (row && row.count > limit)
    throw new BookingError(
      "too-many",
      "Too many tries. Wait a few minutes and try again.",
    );
}

/**
 * The visitor's address. The last one in the list is the one our own host or proxy wrote; the ones before it
 * can be made up by the visitor.
 * shortcut: right for one proxy (Vercel, nginx, Caddy). With none in front a visitor can fake it, and with two
 * everyone shares the inner proxy's address: take the host's own header then.
 */
export function clientIp(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (!ip) return "unknown";
  // One IPv6 customer owns a whole block of addresses: count the block, not the address.
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}
