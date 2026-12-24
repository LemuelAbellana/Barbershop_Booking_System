import { and, asc, eq, gte, lte } from "drizzle-orm";

import { BookingError } from "@/lib/data/source";
import { timeOf } from "@/lib/format";
import type {
  Barber,
  Booking,
  Message,
  Service,
  ShopSettings,
  TimeOff,
} from "@/lib/types";
import type { Db } from "./db/client";
import * as t from "./db/schema";

/** What every server method gets. Tests pass an in-memory database and a fixed clock. */
export interface Ctx {
  db: Db;
  now: () => Date;
  /** The request carries a valid owner login. */
  isOwner: boolean;
}

export const invalid = (message: string) =>
  new BookingError("invalid", message);
export const notFound = (what: string) =>
  new BookingError("not-found", `We couldn't find that ${what}.`);

/** Parses input from the browser, or throws the first problem as text the UI can show. */
export function parse<T>(
  schema: {
    safeParse: (input: unknown) => {
      success: boolean;
      data?: T;
      error?: { issues: { message: string }[] };
    };
  },
  input: unknown,
): T {
  const result = schema.safeParse(input);
  if (!result.success)
    throw invalid(
      result.error?.issues[0]?.message ?? "Check your details and try again.",
    );
  return result.data as T;
}

const ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Unguessable (12 of 32 characters, 60 bits) and easy to read out loud. */
export const newId = (prefix: string) =>
  prefix +
  Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (n) => ID_CHARS[n % 32],
  ).join("");

const optional = <K extends string, V>(key: K, value: V | null) =>
  (value === null ? {} : { [key]: value }) as { [P in K]?: V };

export const toBooking = (row: typeof t.bookings.$inferSelect): Booking => ({
  id: row.id,
  serviceId: row.serviceId,
  barberId: row.barberId,
  date: row.date,
  time: timeOf(row.startMin),
  durationMin: row.durationMin,
  price: row.price,
  status: row.status,
  customerName: row.customerName,
  phone: row.phone,
  createdAt: row.createdAt.toISOString(),
  ...optional("clientId", row.clientId),
  ...optional("email", row.email),
  ...optional("notes", row.notes),
});

export const toService = ({
  sort: _sort,
  isDeleted,
  ...row
}: typeof t.services.$inferSelect): Service =>
  isDeleted ? { ...row, isDeleted } : row;

export const toBarber = ({
  sort: _sort,
  ...row
}: typeof t.barbers.$inferSelect): Barber => ({ ...row, slug: row.id });

export const toTimeOff = (row: typeof t.timeOff.$inferSelect): TimeOff => ({
  id: row.id,
  barberId: row.barberId ?? "shop",
  date: row.date,
  ...optional("reason", row.reason),
});

export const toMessage = (row: typeof t.messages.$inferSelect): Message => ({
  id: row.id,
  kind: row.kind,
  phone: row.phone,
  body: row.body,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
  ...optional("error", row.error),
});

export async function loadServices(db: Db): Promise<Service[]> {
  return (await db.select().from(t.services).orderBy(asc(t.services.sort))).map(
    toService,
  );
}
export async function loadBarbers(db: Db): Promise<Barber[]> {
  return (await db.select().from(t.barbers).orderBy(asc(t.barbers.sort))).map(
    toBarber,
  );
}
export async function loadSettings(db: Db): Promise<ShopSettings> {
  const [row] = await db.select().from(t.settings).where(eq(t.settings.id, 1));
  if (!row)
    throw new Error("The shop has no settings yet. Run `npm run db:seed`.");
  return {
    hours: row.hours,
    cancellationHours: row.cancellationHours,
    depositEnabled: row.depositEnabled,
  };
}

/** Everything the slot logic needs for a range of days, both ends included. */
export async function loadSchedule(db: Db, from: string, to: string) {
  const [services, barbers, settings, bookings, timeOff] = await Promise.all([
    loadServices(db),
    loadBarbers(db),
    loadSettings(db),
    db
      .select()
      .from(t.bookings)
      .where(and(gte(t.bookings.date, from), lte(t.bookings.date, to))),
    db
      .select()
      .from(t.timeOff)
      .where(and(gte(t.timeOff.date, from), lte(t.timeOff.date, to))),
  ]);
  return {
    services,
    barbers,
    hours: settings.hours,
    bookings: bookings.map(toBooking),
    timeOff: timeOff.map(toTimeOff),
  };
}
export type Schedule = Awaited<ReturnType<typeof loadSchedule>>;
