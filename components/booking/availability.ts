import type { DayAvailability } from "@/lib/types";

/** Days fetched from today: the strip shows the first 14, the calendar all of them. */
export const DAYS_AHEAD = 28;
export const STRIP_DAYS = 14;

/** The "any barber" days narrowed to one barber. */
export function forBarber(
  days: DayAvailability[],
  barberId: string,
): DayAvailability[] {
  if (barberId === "any") return days;
  return days.map((day) => {
    if (day.status === "closed") return day;
    const slots = day.slots
      .filter((s) => s.barberIds.includes(barberId))
      .map((s) => ({ time: s.time, barberIds: [barberId] }));
    return {
      date: day.date,
      status: slots.length > 0 ? "open" : "full",
      slots,
    };
  });
}

const firstOpenDay = (days: DayAvailability[]) =>
  days.find((d) => d.slots.length > 0);

export const dayNumber = (date: string) => Number(date.slice(8));

/** react-day-picker works in local dates; the booking works in shop-local "YYYY-MM-DD" text. */
export const toPickerDate = (date: string) =>
  new Date(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)),
  );

export const fromPickerDate = (day: Date) =>
  [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0"),
  ].join("-");

/** The day to show: the requested one, else the first open day (a URL date can be past or too far ahead). */
export const dayToShow = (days: DayAvailability[], date?: string) =>
  days.find((d) => d.date === date) ?? firstOpenDay(days) ?? days[0];
