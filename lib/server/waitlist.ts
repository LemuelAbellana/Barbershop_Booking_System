import { and, eq, inArray, like } from "drizzle-orm";

import { getAvailability } from "@/lib/booking/slots";
import type { DataSource } from "@/lib/data/source";
import { addDays, toShopDate } from "@/lib/format";
import {
  newWaitlistSchema,
  normalizePhone,
  onMenu,
  type Service,
} from "@/lib/types";
import {
  type Ctx,
  invalid,
  loadSchedule,
  notFound,
  parse,
  type Schedule,
} from "./context";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { bookLink, enqueue, texts } from "./messages";

type Methods = Pick<DataSource, "joinWaitlist">;

/** The longest range of days in one request, and how far ahead anyone can book. */
export const MAX_DAYS = 62;

export function refuseFarDate(date: string, now: Date) {
  if (date > addDays(toShopDate(now), MAX_DAYS))
    throw invalid(`Pick a date within the next ${MAX_DAYS} days.`);
}

export function findService(services: Service[], id: string): Service {
  const found = services.find((s) => s.id === id);
  if (!found) throw notFound("service");
  return found;
}
/** For something new. A booking that exists may keep a deleted service. */
export const findOnMenu = (services: Service[], id: string) =>
  findService(onMenu(services), id);

export function waitlistMethods({ db, now }: Ctx): Methods {
  return {
    joinWaitlist: async (input) => {
      const { phone, ...entry } = parse(newWaitlistSchema, input);
      if (entry.date < toShopDate(now()))
        throw invalid("That day has passed. Pick another date.");
      refuseFarDate(entry.date, now());
      const schedule = await loadSchedule(db, entry.date, entry.date);
      const service = findOnMenu(schedule.services, entry.serviceId);
      const isKnownBarber =
        entry.barberId === "any" ||
        schedule.barbers.some((b) => b.id === entry.barberId);
      if (!isKnownBarber) throw notFound("barber");
      const [day] = getAvailability({
        ...schedule,
        service,
        barberId: entry.barberId,
        from: entry.date,
        days: 1,
        now: now(),
      });
      if (day?.status === "open")
        throw invalid("That day still has free times. Pick one of those.");
      await db
        .insert(t.waitlist)
        .values({ ...entry, phone: normalizePhone(phone), createdAt: now() })
        .onConflictDoNothing();
    },
  };
}

/** Takes a phone off that day's list, with any offer that has not gone out yet. */
export async function leaveWaitlist(db: Db, phone: string, date: string) {
  await db
    .delete(t.waitlist)
    .where(and(eq(t.waitlist.phone, phone), eq(t.waitlist.date, date)));
  await db
    .delete(t.messages)
    .where(
      and(
        eq(t.messages.kind, "waitlist"),
        eq(t.messages.status, "queued"),
        like(t.messages.dedupeKey, `waitlist:${date}:${phone}:%`),
      ),
    );
}

const slotsFor = (
  entry: typeof t.waitlist.$inferSelect,
  schedule: Schedule,
  now: Date,
) =>
  getAvailability({
    ...schedule,
    service: findService(schedule.services, entry.serviceId),
    barberId: entry.barberId,
    from: entry.date,
    days: 1,
    now,
  })[0]?.slots ?? [];

/** Offers wait overnight. Removes the ones whose time was taken in the meantime. */
export async function dropStaleOffers(db: Db, now: Date) {
  const offers = await db
    .select()
    .from(t.messages)
    .where(
      and(eq(t.messages.kind, "waitlist"), eq(t.messages.status, "queued")),
    );
  for (const { id, phone, dedupeKey } of offers) {
    const date = dedupeKey.split(":")[1] ?? "";
    const entries = await db
      .select()
      .from(t.waitlist)
      .where(and(eq(t.waitlist.phone, phone), eq(t.waitlist.date, date)));
    const schedule = await loadSchedule(db, date, date);
    if (!entries.some((entry) => slotsFor(entry, schedule, now).length > 0))
      await db
        .delete(t.messages)
        .where(and(eq(t.messages.id, id), eq(t.messages.status, "queued")));
  }
}

/**
 * Texts everyone waiting for that day who can now get a slot. Call it after the change that freed the time.
 * `freed.barberId` "shop" means every barber; without `freed.time` the whole day opened up.
 */
export async function offerToWaitlist(
  db: Db,
  now: Date,
  date: string,
  freed: { barberId: string; time?: string },
) {
  if (date < toShopDate(now)) return;
  // Someone waiting for Mark gains nothing when Jun's time opens up.
  const isForFreedBarber =
    freed.barberId === "shop"
      ? undefined
      : inArray(t.waitlist.barberId, ["any", freed.barberId]);
  const entries = await db
    .select()
    .from(t.waitlist)
    .where(and(eq(t.waitlist.date, date), isForFreedBarber))
    .orderBy(t.waitlist.id);
  if (entries.length === 0) return;

  const schedule = await loadSchedule(db, date, date);
  for (const entry of entries) {
    const { serviceId, barberId, phone } = entry;
    const slots = slotsFor(entry, schedule, now);
    if (slots.length === 0) continue;
    const time = slots.find((s) => s.time === freed.time)?.time;
    await enqueue(db, {
      kind: "waitlist",
      phone,
      body: texts.waitlist(
        date,
        bookLink({
          service: serviceId,
          barber: barberId,
          date,
          ...(time ? { time } : {}),
        }),
      ),
      // Names the phone, not the entry: someone waiting for three services still gets one text.
      // The moment makes it a new event when the same time opens up again later.
      dedupeKey: `waitlist:${date}:${phone}:${freed.barberId}:${freed.time ?? "day"}:${now.getTime()}`,
    });
  }
}
