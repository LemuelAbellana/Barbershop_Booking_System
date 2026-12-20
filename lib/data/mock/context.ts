import { shop } from "@/config/shop";
import { assignBarber, getAvailability } from "@/lib/booking/slots";
import { toShopDate } from "@/lib/format";
import type { Booking, Client, Service, ShopSettings } from "@/lib/types";
import { BookingError } from "../source";
import { type Overlay, mergeById, readOverlay, writeOverlay } from "./store";
import { seedFor } from "./seed";

export interface MockOptions {
  /** Pass a fixed clock in tests. */
  now?: () => Date;
  latencyMs?: number;
}

export const randomId = (prefix: string) =>
  `${prefix}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
export const invalid = (message: string) =>
  new BookingError("invalid", message);
const notFound = (what: string) =>
  new BookingError("not-found", `We couldn't find that ${what}.`);

/** Seed data plus the saved browser changes, as one read-only view for one call. */
function takeSnapshot(current: Date) {
  const seed = seedFor(toShopDate(current));
  const overlay = readOverlay();
  const settings: ShopSettings = overlay.settings ?? {
    hours: shop.hours,
    cancellationHours: shop.policies.cancellationHours,
    depositEnabled: shop.features.deposits,
  };
  const services = mergeById(seed.services, overlay.services);
  // Services added in admin have no barber list, so every barber does them.
  const addedIds = overlay.services
    .map((x) => x.id)
    .filter((id) => !seed.services.some((x) => x.id === id));
  return {
    now: current,
    seed,
    barbers: seed.barbers.map((b) => ({
      ...b,
      serviceIds: [...b.serviceIds, ...addedIds],
    })),
    overlay,
    settings,
    services,
    bookings: mergeById(seed.bookings, overlay.bookings),
    clients: mergeById(seed.clients, overlay.clients),
    queue: overlay.queue ?? seed.queue,
  };
}
export type Snapshot = ReturnType<typeof takeSnapshot>;

export function createContext({
  now = () => new Date(),
  latencyMs = 0,
}: MockOptions = {}) {
  const run = async <T>(fn: () => T): Promise<T> => {
    if (latencyMs > 0)
      await new Promise((resolve) => setTimeout(resolve, latencyMs));
    return fn();
  };

  return {
    /** Read: build the snapshot, run `fn`. Never writes. */
    read: <T>(fn: (s: Snapshot) => T): Promise<T> =>
      run(() => fn(takeSnapshot(now()))),
    /** Write: run `fn` on the snapshot's overlay, then save it. A throw saves nothing. */
    write: <T>(fn: (s: Snapshot, overlay: Overlay) => T): Promise<T> =>
      run(() => {
        const s = takeSnapshot(now());
        const result = fn(s, s.overlay);
        writeOverlay(s.overlay);
        return result;
      }),
  };
}
export type Context = ReturnType<typeof createContext>;

export function findService(s: Snapshot, id: string): Service {
  const found = s.services.find((x) => x.id === id);
  if (!found) throw notFound("service");
  return found;
}
export function findBooking(s: Snapshot, id: string): Booking {
  const found = s.bookings.find((b) => b.id === id);
  if (!found) throw notFound("booking");
  return found;
}
export function findClient(s: Snapshot, id: string): Client {
  const found = s.clients.find((c) => c.id === id);
  if (!found) throw notFound("client");
  return found;
}

/** Visits and last visit come from finished bookings, so they follow status changes. */
export function withStats(s: Snapshot, c: Client): Client {
  const dates = s.bookings
    .filter((b) => b.clientId === c.id && b.status === "done")
    .map((b) => b.date)
    .sort();
  const last = dates.at(-1);
  return { ...c, visits: dates.length, ...(last ? { lastVisit: last } : {}) };
}

/** The barber who will cut at that time, or a "slot-taken" error. */
export function resolveBarber(
  s: Snapshot,
  service: Service,
  barberId: string,
  date: string,
  time: string,
  bookings: Booking[],
): string {
  const [day] = getAvailability({
    service,
    barbers: s.barbers,
    hours: s.settings.hours,
    bookings,
    barberId,
    from: date,
    days: 1,
    now: s.now,
  });
  const slot = day?.slots.find((x) => x.time === time);
  if (!slot) {
    throw new BookingError(
      "slot-taken",
      "That time was just taken. Pick another slot.",
    );
  }
  return barberId === "any"
    ? assignBarber(slot.barberIds, bookings, date)
    : barberId;
}
