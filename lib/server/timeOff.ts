import { and, asc, eq, gte, lte } from "drizzle-orm";
import { z } from "zod";

import { assignBarber, isBarberFree } from "@/lib/booking/slots";
import type { DataSource } from "@/lib/data/source";
import { addDays, minutesOf, shopInstant, toShopDate } from "@/lib/format";
import {
  type Booking,
  type NewTimeOff,
  newTimeOffSchema,
  type TimeOff,
} from "@/lib/types";
import { barberName, lockDays, retryOverlap } from "./bookingRules";
import {
  type Ctx,
  invalid,
  loadSchedule,
  notFound,
  parse,
  type Schedule,
  toTimeOff,
} from "./context";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { enqueue, texts } from "./messages";
import { MAX_DAYS, offerToWaitlist } from "./waitlist";

type Methods = Pick<
  DataSource,
  "listTimeOff" | "previewTimeOff" | "addTimeOff" | "removeTimeOff"
>;

type DayOff = Pick<TimeOff, "barberId" | "date">;

/** The barber or the whole shop has time off that day. */
export const isOff = (timeOff: DayOff[], b: Booking) =>
  timeOff.some(
    (o) =>
      o.date === b.date && (o.barberId === "shop" || o.barberId === b.barberId),
  );

const daysOf = ({ barberId, from, to }: NewTimeOff): DayOff[] => {
  const days: DayOff[] = [];
  for (let date = from; date <= to; date = addDays(date, 1))
    days.push({ barberId, date });
  return days;
};

/**
 * What happens to each booking that loses its barber: another barber (`barberId`) at the same time, or nobody (null).
 * Bookings that already had no barber that day were handled when that earlier day off was added.
 */
function planTimeOff(
  schedule: Schedule,
  off: NewTimeOff,
  now: Date,
): { booking: Booking; barberId: string | null }[] {
  const added = daysOf(off);
  const timeOff = [
    ...schedule.timeOff,
    ...added.map((day) => ({ ...day, id: 0 })),
  ];
  const affected = schedule.bookings
    .filter(
      (b) =>
        b.status === "confirmed" &&
        shopInstant(b.date, b.time) > now &&
        isOff(added, b) &&
        !isOff(schedule.timeOff, b),
    )
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  let bookings = schedule.bookings;
  return affected.map((booking) => {
    const start = minutesOf(booking.time);
    const end = start + booking.durationMin;
    const free = schedule.barbers
      .filter(
        (b) =>
          b.serviceIds.includes(booking.serviceId) &&
          isBarberFree(b, booking.date, start, end, bookings, timeOff),
      )
      .map((b) => b.id);
    if (free.length === 0) return { booking, barberId: null };
    const barberId = assignBarber(free, bookings, booking.date);
    // The next booking in the plan must see this barber as taken.
    bookings = bookings.map((b) =>
      b.id === booking.id ? { ...b, barberId } : b,
    );
    return { booking, barberId };
  });
}
type Plan = ReturnType<typeof planTimeOff>;

const impactOf = (plan: Plan) => {
  const moved = plan.filter((p) => p.barberId !== null).length;
  return { moved, toRebook: plan.length - moved };
};

function parseTimeOff(input: NewTimeOff, now: Date): NewTimeOff {
  const off = parse(newTimeOffSchema, input);
  if (off.from < toShopDate(now))
    throw invalid("Time off can't start in the past.");
  if (off.to >= addDays(off.from, MAX_DAYS))
    throw invalid(`Add at most ${MAX_DAYS} days at a time.`);
  return off;
}

async function loadPlan(db: Db, off: NewTimeOff, now: Date) {
  const schedule = await loadSchedule(db, off.from, off.to);
  if (
    off.barberId !== "shop" &&
    !schedule.barbers.some((b) => b.id === off.barberId)
  )
    throw notFound("barber");
  return { schedule, plan: planTimeOff(schedule, off, now) };
}

export function timeOffMethods({ db, now }: Ctx): Methods {
  return {
    listTimeOff: async () => {
      const rows = await db
        .select()
        .from(t.timeOff)
        .where(gte(t.timeOff.date, toShopDate(now())))
        .orderBy(asc(t.timeOff.date), asc(t.timeOff.id));
      return rows.map(toTimeOff);
    },

    previewTimeOff: async (input) => {
      const off = parseTimeOff(input, now());
      return impactOf((await loadPlan(db, off, now())).plan);
    },

    addTimeOff: async (input) => {
      const off = parseTimeOff(input, now());
      return retryOverlap(db, async (tx) => {
        await lockDays(tx, off.from, off.to);
        // A client cancelling or moving right now finishes first, so the plan never undoes their change.
        await tx
          .select({ id: t.bookings.id })
          .from(t.bookings)
          .where(
            and(
              gte(t.bookings.date, off.from),
              lte(t.bookings.date, off.to),
              eq(t.bookings.status, "confirmed"),
            ),
          )
          .orderBy(t.bookings.id)
          .for("update");
        const { schedule, plan } = await loadPlan(tx, off, now());
        await tx
          .insert(t.timeOff)
          .values(
            daysOf(off).map(({ barberId, date }) => ({
              barberId: barberId === "shop" ? null : barberId,
              date,
              reason: off.reason || null,
            })),
          )
          .onConflictDoNothing();
        for (const { booking, barberId } of plan) {
          const { id, phone, date, time } = booking;
          if (barberId === null) {
            await enqueue(tx, {
              kind: "pick-new-time",
              phone,
              body: texts.pickNewTime(booking, id),
              dedupeKey: `pick-new-time:${id}:${date}:${time}`,
            });
            continue;
          }
          await tx
            .update(t.bookings)
            .set({ barberId })
            .where(eq(t.bookings.id, id));
          await enqueue(tx, {
            kind: "barber-changed",
            phone,
            body: texts.barberChanged(
              booking,
              barberName(schedule.barbers, barberId),
              id,
            ),
            dedupeKey: `barber-changed:${id}:${barberId}:${date}:${time}:${now().getTime()}`,
          });
        }
        return impactOf(plan);
      });
    },

    removeTimeOff: async (rawId) => {
      const id = parse(z.int32("Pick a day off from the list."), rawId);
      await db.transaction(async (tx) => {
        const [row] = await tx
          .delete(t.timeOff)
          .where(eq(t.timeOff.id, id))
          .returning();
        if (!row) throw notFound("day off");
        const { barberId, date } = toTimeOff(row);
        await offerToWaitlist(tx, now(), date, { barberId });
      });
    },
  };
}
