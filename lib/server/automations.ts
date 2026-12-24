import { and, eq, lt, lte, or, sql } from "drizzle-orm";

import { addDays, minutesOf, toShopDate, toShopTime } from "@/lib/format";
import { barberName } from "./bookingRules";
import { type Ctx, loadSchedule } from "./context";
import * as t from "./db/schema";
import { logError } from "./log";
import { enqueue, texts } from "./messages";
import { flushMessages } from "./sms";
import { isOff } from "./timeOff";

const KEEP_MESSAGES_DAYS = 90;

async function remindTomorrow({ db, now }: Ctx) {
  const today = toShopDate(now());
  const time = toShopTime(now());
  if (time < "10:00" || time >= "20:00") return;
  const tomorrow = addDays(today, 1);
  await db.transaction(async (tx) => {
    // Locked, so a client who cancels right now is not reminded of a booking they no longer have.
    await tx
      .select({ id: t.bookings.id })
      .from(t.bookings)
      .where(
        and(eq(t.bookings.date, tomorrow), eq(t.bookings.status, "confirmed")),
      )
      .orderBy(t.bookings.id)
      .for("update");
    const schedule = await loadSchedule(tx, tomorrow, tomorrow);
    const due = schedule.bookings.filter(
      (b) =>
        b.status === "confirmed" &&
        toShopDate(new Date(b.createdAt)) < today &&
        !isOff(schedule.timeOff, b),
    );
    for (const b of due)
      await enqueue(tx, {
        kind: "reminder",
        phone: b.phone,
        body: texts.reminder(b, barberName(schedule.barbers, b.barberId), b.id),
        dedupeKey: `reminder:${b.id}:${b.date}:${b.time}`,
      });
  });
}

/** Counts from the arrival, so a client who came late is not marked done while still in the chair. */
async function finishArrived({ db, now }: Ctx) {
  const today = toShopDate(now());
  await db
    .update(t.bookings)
    .set({ status: "done" })
    .where(
      and(
        eq(t.bookings.status, "arrived"),
        or(
          lt(t.bookings.date, today),
          and(
            eq(t.bookings.date, today),
            lte(
              sql`greatest(${t.bookings.startMin}, ${t.bookings.arrivedMin}) + ${t.bookings.durationMin}`,
              minutesOf(toShopTime(now())),
            ),
          ),
        ),
      ),
    );
}

async function cleanUp({ db, now }: Ctx) {
  const today = toShopDate(now());
  const oldest = new Date(now().getTime() - KEEP_MESSAGES_DAYS * 86_400_000);
  await db.delete(t.queueEntries).where(lt(t.queueEntries.date, today));
  await db.delete(t.waitlist).where(lt(t.waitlist.date, today));
  await db.delete(t.rateLimits).where(lte(t.rateLimits.resetAt, now()));
  await db.delete(t.messages).where(lt(t.messages.createdAt, oldest));
}

/** One tick of the shop's housekeeping. Safe to run every minute, and twice at once. */
export async function runAutomations(ctx: Ctx): Promise<void> {
  const steps = { remindTomorrow, finishArrived, cleanUp, flushMessages };
  for (const [name, step] of Object.entries(steps)) {
    try {
      await step(ctx);
    } catch (error) {
      logError(`Automation ${name}`, error);
    }
  }
}
