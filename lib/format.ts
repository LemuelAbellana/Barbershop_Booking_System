import { shop } from "@/config/shop";

const { locale, currency, timezone } = shop;

// shortcut: fixed +08:00 offset. Asia/Manila has no daylight saving; revisit if the shop moves timezone.
const SHOP_OFFSET = "+08:00";

const money = new Intl.NumberFormat(locale, {
  style: "currency",
  currency,
  minimumFractionDigits: 0,
});
const oneDecimal = new Intl.NumberFormat(locale, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const weekdayShort = new Intl.DateTimeFormat(locale, {
  timeZone: timezone,
  weekday: "short",
});
const dateShort = new Intl.DateTimeFormat(locale, {
  timeZone: timezone,
  weekday: "short",
  month: "short",
  day: "numeric",
});
const dateLong = new Intl.DateTimeFormat(locale, {
  timeZone: timezone,
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

export const formatPrice = (amount: number) => money.format(amount);
export const formatRating = (rating: number) => oneDecimal.format(rating);

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

/** "14:30" -> "2:30 PM". */
export function formatTime(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "2027-01-08" as the shop's calendar day, read at noon so no offset can move it. */
const dayAtNoon = (date: string) => new Date(`${date}T12:00:00${SHOP_OFFSET}`);

export const formatDate = (date: string) => dateShort.format(dayAtNoon(date));
export const formatDateLong = (date: string) =>
  dateLong.format(dayAtNoon(date));
export const formatWeekdayShort = (date: string) =>
  weekdayShort.format(dayAtNoon(date));

/** "Today 3:00 PM", "Tomorrow 10:00 AM", "Sat, Jan 9 2:30 PM". */
export function formatSlotLabel(date: string, time: string, now: Date): string {
  const today = toShopDate(now);
  const day =
    date === today
      ? "Today"
      : date === addDays(today, 1)
        ? "Tomorrow"
        : formatDate(date);
  return `${day} ${formatTime(time)}`;
}

function partsOf(now: Date) {
  const get = Object.fromEntries(
    dateParts.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return {
    date: `${get.year}-${get.month}-${get.day}`,
    time: `${get.hour}:${get.minute}`,
  };
}

/** Today's calendar day in the shop timezone. */
export const toShopDate = (now: Date) => partsOf(now).date;
/** Current clock time in the shop timezone, "HH:mm". */
export const toShopTime = (now: Date) => partsOf(now).time;

export function addDays(date: string, days: number): string {
  return toShopDate(new Date(dayAtNoon(date).getTime() + days * 86_400_000));
}
/** 0 (Sunday) to 6 (Saturday). */
export const weekdayOf = (date: string) =>
  new Date(`${date}T00:00:00Z`).getUTCDay();
export const minutesOf = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};
export const timeOf = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
/** The exact moment a shop-local date and time happen. */
export const shopInstant = (date: string, time: string) =>
  new Date(`${date}T${time}:00${SHOP_OFFSET}`);

/** "09175550101" or "+63 917 555 0101" -> "0917 555 0101". */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/[\s\-().]/g, "").replace(/^\+?63/, "0");
  return /^0\d{10}$/.test(digits)
    ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
    : phone;
}
