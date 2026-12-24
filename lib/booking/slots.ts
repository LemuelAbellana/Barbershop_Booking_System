import {
  addDays,
  minutesOf,
  shopInstant,
  timeOf,
  toShopDate,
  toShopTime,
  weekdayOf,
} from "@/lib/format";
import type {
  AvailableSlot,
  Barber,
  Booking,
  DayAvailability,
  DayHours,
  Service,
  Slot,
  TimeOff,
} from "@/lib/types";

/** Start times sit on a half-hour grid. */
const SLOT_STEP_MIN = 30;
export const LUNCH_MIN = 60;

export interface AvailabilityParams {
  service: Service;
  barbers: Barber[];
  hours: DayHours[];
  bookings: Booking[];
  timeOff: TimeOff[];
  barberId: string | "any";
  /** First day, shop-local "YYYY-MM-DD". */
  from: string;
  days: number;
  now: Date;
  /** A booking to ignore, so a reschedule can pick its own slot again. */
  excludeBookingId?: string;
}

export function hoursFor(
  hours: DayHours[],
  weekday: number,
): { open: string; close: string } | null {
  const entry = hours.find((h) => h.day === weekday);
  return !entry || "closed" in entry ? null : entry;
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart < bEnd && bStart < aEnd;

/** On shift that day: not their weekly day off, and no time off for them or the whole shop. */
export const isWorking = (barber: Barber, date: string, timeOff: TimeOff[]) =>
  !barber.daysOff.includes(weekdayOf(date)) &&
  !timeOff.some(
    (t) =>
      t.date === date && (t.barberId === "shop" || t.barberId === barber.id),
  );

/** `start` and `end` are minutes after midnight. */
export function isBarberFree(
  barber: Barber,
  date: string,
  start: number,
  end: number,
  bookings: Pick<
    Booking,
    "barberId" | "date" | "time" | "durationMin" | "status"
  >[],
  timeOff: TimeOff[],
): boolean {
  if (!isWorking(barber, date, timeOff)) return false;
  const lunch = minutesOf(barber.lunchStart);
  if (overlaps(start, end, lunch, lunch + LUNCH_MIN)) return false;
  return !bookings.some((b) => {
    if (b.barberId !== barber.id || b.date !== date || b.status === "cancelled")
      return false;
    const bStart = minutesOf(b.time);
    return overlaps(start, end, bStart, bStart + b.durationMin);
  });
}

function availabilityForDay(
  p: AvailabilityParams,
  date: string,
): DayAvailability {
  const range = hoursFor(p.hours, weekdayOf(date));
  const isShopOff = p.timeOff.some(
    (t) => t.date === date && t.barberId === "shop",
  );
  if (!range || isShopOff) return { date, status: "closed", slots: [] };
  if (date < toShopDate(p.now)) return { date, status: "full", slots: [] };

  const asked =
    p.barberId === "any"
      ? p.barbers
      : p.barbers.filter((b) => b.id === p.barberId);
  const eligible = asked.filter((b) => b.serviceIds.includes(p.service.id));
  const open = minutesOf(range.open);
  const close = minutesOf(range.close);
  const isToday = date === toShopDate(p.now);
  const nowMin = isToday ? minutesOf(toShopTime(p.now)) : -1;

  const slots: AvailableSlot[] = [];
  for (
    let start = open;
    start + p.service.durationMin <= close;
    start += SLOT_STEP_MIN
  ) {
    if (start <= nowMin) continue;
    const end = start + p.service.durationMin;
    const barberIds = eligible
      .filter((b) => isBarberFree(b, date, start, end, p.bookings, p.timeOff))
      .map((b) => b.id);
    if (barberIds.length > 0) slots.push({ time: timeOf(start), barberIds });
  }
  return { date, status: slots.length > 0 ? "open" : "full", slots };
}

/** One entry per day from `from`, in shop time. Pure: pass `now` in. */
export function getAvailability(p: AvailabilityParams): DayAvailability[] {
  const busy = {
    ...p,
    bookings: p.bookings.filter((b) => b.id !== p.excludeBookingId),
  };
  return Array.from({ length: p.days }, (_, i) =>
    availabilityForDay(busy, addDays(p.from, i)),
  );
}

export type Period = "morning" | "afternoon" | "evening";

const periodOf = (time: string): Period => {
  const m = minutesOf(time);
  return m < 12 * 60 ? "morning" : m < 17 * 60 ? "afternoon" : "evening";
};

export function groupByPeriod(
  slots: AvailableSlot[],
): { period: Period; slots: AvailableSlot[] }[] {
  return (["morning", "afternoon", "evening"] as const)
    .map((period) => ({
      period,
      slots: slots.filter((s) => periodOf(s.time) === period),
    }))
    .filter((g) => g.slots.length > 0);
}

/** First free slot in the days given. Pass days fetched with barber "any" to get each barber's next slot. */
export function nextFreeSlot(
  days: DayAvailability[],
  barberId?: string,
): Slot | null {
  for (const d of days) {
    for (const s of d.slots) {
      const id = barberId
        ? s.barberIds.find((b) => b === barberId)
        : s.barberIds[0];
      if (id) return { date: d.date, time: s.time, barberId: id };
    }
  }
  return null;
}

/** For a full day: the same time with another barber, then the next date with a slot. Pass "any barber" days. */
export function findFallbacks(
  days: DayAvailability[],
  target: { date: string; time: string },
) {
  const sameTime =
    days
      .find((d) => d.date === target.date)
      ?.slots.find((s) => s.time === target.time) ?? null;
  const nextDate =
    days.find((d) => d.date > target.date && d.slots.length > 0)?.date ?? null;
  return { sameTime, nextDate };
}

/** For "any barber": the free barber with the lightest day, first in the list on a tie. */
export function assignBarber(
  barberIds: string[],
  bookings: Booking[],
  date: string,
): string {
  const load = (id: string) =>
    bookings.filter(
      (b) => b.barberId === id && b.date === date && b.status !== "cancelled",
    ).length;
  const sorted = [...barberIds].sort((a, b) => load(a) - load(b));
  const best = sorted[0];
  if (!best) throw new Error("No barber is free for this slot.");
  return best;
}

export type OpenStatus =
  | { isOpen: true; closesAt: string }
  | { isOpen: false; opensAt: string; opensOn: string };

export function openStatus(hours: DayHours[], now: Date): OpenStatus {
  const today = toShopDate(now);
  const minutes = minutesOf(toShopTime(now));
  const todayRange = hoursFor(hours, weekdayOf(today));
  if (
    todayRange &&
    minutes >= minutesOf(todayRange.open) &&
    minutes < minutesOf(todayRange.close)
  ) {
    return { isOpen: true, closesAt: todayRange.close };
  }
  for (
    let i = todayRange && minutes < minutesOf(todayRange.open) ? 0 : 1;
    i <= 7;
    i++
  ) {
    const date = addDays(today, i);
    const range = hoursFor(hours, weekdayOf(date));
    if (range) return { isOpen: false, opensAt: range.open, opensOn: date };
  }
  throw new Error("The shop has no opening hours set.");
}

export function isFreeCancellation(
  booking: Booking,
  now: Date,
  cancellationHours: number,
): boolean {
  const start = shopInstant(booking.date, booking.time).getTime();
  return start - now.getTime() >= cancellationHours * 3_600_000;
}
