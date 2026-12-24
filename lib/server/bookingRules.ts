import { and, eq, gt, or, sql } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";

import { shop } from "@/config/shop";
import { BookingError } from "@/lib/data/source";
import { minutesOf, shopInstant, toShopDate, toShopTime } from "@/lib/format";
import type { Barber, Booking, BookingStatus } from "@/lib/types";
import { type Db, isOverlapError } from "./db/client";
import * as t from "./db/schema";

export const slotTaken = () =>
  new BookingError(
    "slot-taken",
    "That time was just taken. Pick another slot.",
  );

export function refuseBlocked(client?: typeof t.clients.$inferSelect) {
  if (client?.blockedBy)
    throw new BookingError(
      "blocked",
      `This number can't book online. Call the shop on ${shop.contact.phone}.`,
    );
}

/**
 * One change at a time per shop day, both ends included, until the transaction ends. Without it, a booking made
 * while a day off is being saved would land on that day off. Take it before locking any row, so nobody deadlocks.
 */
export async function lockDays(tx: Db, from: string, to = from) {
  await tx.execute(
    sql`select pg_advisory_xact_lock((d - date '2000-01-01')::bigint)
        from (select ${from}::date + i as d
              from generate_series(0, ${to}::date - ${from}::date) i) days`,
  );
}

/** Runs a transaction again when Postgres refuses it because someone else just took the time. */
export async function retryOverlap<T>(
  db: Db,
  run: (tx: Db) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await db.transaction(run);
    } catch (error) {
      if (!isOverlapError(error)) throw error;
    }
  }
  throw slotTaken();
}

/** Bookings that have not started yet. */
export const isUpcoming = (now: Date) =>
  or(
    gt(t.bookings.date, toShopDate(now)),
    and(
      eq(t.bookings.date, toShopDate(now)),
      gt(t.bookings.startMin, minutesOf(toShopTime(now))),
    ),
  );
export const hasStarted = (b: Booking, now: Date) =>
  shopInstant(b.date, b.time) <= now;

export const barberName = (barbers: Barber[], id: string) =>
  barbers.find((b) => b.id === id)?.name ?? "your barber";

const isOver = (status: BookingStatus) =>
  status === "done" || status === "no-show";

/**
 * What a new status changes about the time. Done early or a no-show frees the chair from now on, so a walk-in or an
 * online booking can have it. Undoing that takes the booked time back, and Postgres refuses if someone else has it.
 */
export function chairTime(
  booking: Booking,
  to: BookingStatus,
  now: Date,
): PgUpdateSetSource<typeof t.bookings> {
  const elapsed = Math.floor(
    (now.getTime() - shopInstant(booking.date, booking.time).getTime()) /
      60_000,
  );
  if (isOver(to) && !isOver(booking.status))
    return elapsed > 0 && elapsed < booking.durationMin
      ? { durationMin: elapsed, bookedMin: booking.durationMin }
      : {};
  return {
    ...(!isOver(to) && isOver(booking.status)
      ? {
          durationMin: sql`coalesce(${t.bookings.bookedMin}, ${t.bookings.durationMin})`,
          bookedMin: null,
        }
      : {}),
    // Undoing "done" keeps the first arrival.
    ...(to === "arrived" && booking.status !== "done"
      ? {
          arrivedMin:
            booking.date === toShopDate(now)
              ? minutesOf(toShopTime(now))
              : null,
        }
      : {}),
  };
}

/** Blocks a client who reached the no-show limit, and lifts that block when a no-show is undone. */
export async function updateNoShowBlock(
  tx: Db,
  clientId: string,
  isNoShow: boolean,
) {
  // Locked before counting: two no-shows marked at the same moment must see each other.
  const [client] = await tx
    .select()
    .from(t.clients)
    .where(eq(t.clients.id, clientId))
    .for("update");
  const noShows = await tx.$count(
    t.bookings,
    and(eq(t.bookings.clientId, clientId), eq(t.bookings.status, "no-show")),
  );
  const isOverLimit = noShows >= shop.policies.noShowLimit;
  const shouldBlock = isNoShow && isOverLimit && client?.blockedBy === null;
  const shouldLift =
    !isNoShow && !isOverLimit && client?.blockedBy === "no-shows";
  if (shouldBlock || shouldLift)
    await tx
      .update(t.clients)
      .set({ blockedBy: shouldBlock ? "no-shows" : null })
      .where(eq(t.clients.id, clientId));
}
