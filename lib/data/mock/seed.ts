import { shop } from "@/config/shop";
import { hoursFor } from "@/lib/booking/slots";
import { addDays, minutesOf, timeOf, weekdayOf } from "@/lib/format";
import type {
  Barber,
  Booking,
  Client,
  QueueEntry,
  Review,
  Service,
} from "@/lib/types";
import {
  BLOCKED_CLIENT_ID,
  barbers,
  clients,
  services,
  walkIns,
} from "./catalog";
import { reviewRows } from "./reviews";

const CELL = 30;
const LUNCH = 60;

export interface Seed {
  today: string;
  services: Service[];
  barbers: Barber[];
  clients: Client[];
  bookings: Booking[];
  reviews: Review[];
  queue: QueueEntry[];
}

/** Small seeded PRNG, so server and browser build the same data. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a, to turn "date + barber" into a PRNG seed. */
function hashOf(text: string): number {
  let h = 0x811c9dc5;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return h >>> 0;
}

/** Waits assume two barbers free for walk-ins. */
export function withWaits(
  entries: Omit<QueueEntry, "estimatedWaitMin">[],
  all: Service[],
): QueueEntry[] {
  let ahead = 0;
  return entries.map((e) => {
    const entry = { ...e, estimatedWaitMin: Math.round(ahead / 2 / 5) * 5 };
    ahead += all.find((s) => s.id === e.serviceId)?.durationMin ?? 30;
    return entry;
  });
}

function nextSaturday(today: string): string {
  const ahead = (6 - weekdayOf(today) + 7) % 7;
  return addDays(today, ahead === 0 ? 7 : ahead);
}

/** Fill one barber's day with bookings: about 65% of cells, or every cell when `isFull`. */
function fillDay(
  barber: Barber,
  range: { open: string; close: string },
  isFull: boolean,
  rng: () => number,
): { time: string; service: Service }[] {
  const open = minutesOf(range.open);
  const close = minutesOf(range.close);
  const lunch = minutesOf(barber.lunchStart);
  const own = services.filter((s) => barber.serviceIds.includes(s.id));
  const shortest = own.reduce((a, b) =>
    b.durationMin < a.durationMin ? b : a,
  );
  const taken = new Set<number>();
  const starts: number[] = [];
  for (let m = open; m < close; m += CELL)
    if (m < lunch || m >= lunch + LUNCH) starts.push(m);
  const target = isFull ? 1 : 0.6 + rng() * 0.1;
  // Fisher-Yates, so every JS engine gives the same order.
  if (!isFull) {
    for (let i = starts.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [starts[i], starts[j]] = [starts[j]!, starts[i]!];
    }
  }

  const fits = (start: number, s: Service) => {
    const end = start + s.durationMin;
    if (end > close || (start < lunch + LUNCH && end > lunch)) return false;
    for (let m = start; m < end; m += CELL) if (taken.has(m)) return false;
    return true;
  };
  const picked: { time: string; service: Service }[] = [];
  for (const start of starts) {
    if (taken.size / starts.length >= target && !isFull) break;
    if (taken.has(start)) continue;
    const wanted = own[Math.floor(rng() * own.length)] ?? shortest;
    const chosen = fits(start, wanted)
      ? wanted
      : fits(start, shortest)
        ? shortest
        : null;
    if (!chosen) continue;
    for (let m = start; m < start + chosen.durationMin; m += CELL) taken.add(m);
    picked.push({ time: timeOf(start), service: chosen });
  }
  return picked.sort((a, b) => a.time.localeCompare(b.time));
}

function buildBookings(today: string): Booking[] {
  const saturday = nextSaturday(today);
  const bookable = clients.filter((c) => !c.isBlocked);
  const out: Booking[] = [];
  for (let offset = -7; offset <= 13; offset++) {
    const date = addDays(today, offset);
    const range = hoursFor(shop.hours, weekdayOf(date));
    if (!range) continue;
    for (const barber of barbers) {
      if (barber.daysOff.includes(weekdayOf(date))) continue;
      // Seeded per day and barber, so a date's bookings don't change when today moves.
      const rng = mulberry32(hashOf(`${date}|${barber.id}`));
      for (const { time, service } of fillDay(
        barber,
        range,
        date === saturday,
        rng,
      )) {
        const c = bookable[Math.floor(rng() * bookable.length)] ?? clients[0]!;
        const roll = rng();
        out.push({
          id: `bk-${date.replaceAll("-", "")}-${barber.id}-${time.replace(":", "")}`,
          serviceId: service.id,
          barberId: barber.id,
          date,
          time,
          durationMin: service.durationMin,
          price: service.price,
          status:
            date < today
              ? roll < 0.08
                ? "no-show"
                : roll < 0.14
                  ? "cancelled"
                  : "done"
              : "confirmed",
          clientId: c.id,
          customerName: c.name,
          phone: c.phone,
          createdAt: `${addDays(date, -2)}T09:00:00+08:00`,
        });
      }
    }
  }
  // The blocked client earned the block: three past no-shows.
  const blocked = clients.find((c) => c.id === BLOCKED_CLIENT_ID);
  const past = out.filter((b) => b.date < today);
  for (const i of [3, 30, 60]) {
    const b = past[i];
    if (b && blocked)
      Object.assign(b, {
        clientId: blocked.id,
        customerName: blocked.name,
        phone: blocked.phone,
        status: "no-show",
      });
  }
  return out;
}

const seeds = new Map<string, Seed>();

/** All mock data for one shop day. Cached, and the same for the same `today`. */
export function seedFor(today: string): Seed {
  const cached = seeds.get(today);
  if (cached) return cached;
  const seed: Seed = {
    today,
    services,
    barbers,
    clients,
    bookings: buildBookings(today),
    reviews: reviewRows.map(([author, rating, text, barberId, daysAgo], i) => ({
      id: `rv-${String(i + 1).padStart(2, "0")}`,
      author,
      rating,
      text,
      date: addDays(today, -daysAgo),
      ...(barberId ? { barberId } : {}),
    })),
    queue: withWaits(walkIns, services),
  };
  seeds.clear();
  seeds.set(today, seed);
  return seed;
}
