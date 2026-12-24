import { and, asc, desc, eq, gte, lte } from "drizzle-orm";

import { hoursFor } from "@/lib/booking/slots";
import type { DataSource } from "@/lib/data/source";
import {
  addDays,
  minutesOf,
  shopInstant,
  toShopDate,
  weekdayOf,
} from "@/lib/format";
import type { Attention } from "@/lib/types";
import { isUpcoming } from "./bookingRules";
import {
  type Ctx,
  loadSettings,
  toBooking,
  toMessage,
  toTimeOff,
} from "./context";
import * as t from "./db/schema";
import { isOff } from "./timeOff";

type Methods = Pick<DataSource, "getAttention">;

const DAYS_BACK = 7;
/** Staff get this long after a cut to mark it before we ask. */
const GRACE_MIN = 15;

export function attentionMethods({ db, now }: Ctx): Methods {
  return {
    getAttention: async () => {
      const today = toShopDate(now());
      const [upcoming, timeOff, { hours }, past, failed] = await Promise.all([
        db
          .select()
          .from(t.bookings)
          .where(and(eq(t.bookings.status, "confirmed"), isUpcoming(now())))
          .orderBy(
            asc(t.bookings.date),
            asc(t.bookings.startMin),
            asc(t.bookings.id),
          ),
        db.select().from(t.timeOff).where(gte(t.timeOff.date, today)),
        loadSettings(db),
        db
          .select()
          .from(t.bookings)
          .where(
            and(
              eq(t.bookings.status, "confirmed"),
              gte(t.bookings.date, addDays(today, -DAYS_BACK)),
              lte(t.bookings.date, today),
            ),
          )
          // The id keeps two bookings at the same time from swapping places under the owner's finger.
          .orderBy(
            desc(t.bookings.date),
            desc(t.bookings.startMin),
            desc(t.bookings.id),
          ),
        db
          .select()
          .from(t.messages)
          .where(
            and(
              eq(t.messages.status, "failed"),
              gte(
                t.messages.createdAt,
                new Date(now().getTime() - DAYS_BACK * 86_400_000),
              ),
            ),
          )
          .orderBy(desc(t.messages.id)),
      ]);
      const unmarked = past.map(toBooking).filter((b) => {
        const minutesSinceStart =
          (now().getTime() - shopInstant(b.date, b.time).getTime()) / 60_000;
        return minutesSinceStart > b.durationMin + GRACE_MIN;
      });
      const daysOff = timeOff.map(toTimeOff);
      const toMove = upcoming.map(toBooking).flatMap((booking): Attention[] => {
        if (isOff(daysOff, booking)) return [{ kind: "barber-off", booking }];
        // The owner changed the weekly hours after this was booked.
        const range = hoursFor(hours, weekdayOf(booking.date));
        const start = minutesOf(booking.time);
        const isInHours =
          range &&
          start >= minutesOf(range.open) &&
          start + booking.durationMin <= minutesOf(range.close);
        return isInHours ? [] : [{ kind: "shop-closed", booking }];
      });
      return [
        ...toMove,
        ...unmarked.map((booking) => ({ kind: "unmarked" as const, booking })),
        ...failed.map((row) => ({
          kind: "text-failed" as const,
          message: toMessage(row),
        })),
      ];
    },
  };
}
