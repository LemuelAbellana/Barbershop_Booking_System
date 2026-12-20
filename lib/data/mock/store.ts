import { z } from "zod";
import {
  type Booking,
  type Client,
  type NewWaitlistEntry,
  type QueueEntry,
  type Service,
  type ShopSettings,
  settingsSchema,
} from "@/lib/types";

/** Changes made in the browser. Stored on top of the seed data and kept in localStorage. */
export interface Overlay {
  bookings: Booking[];
  clients: Client[];
  services: Service[];
  waitlist: NewWaitlistEntry[];
  queue?: QueueEntry[];
  settings?: ShopSettings;
}

// Saved data is only trusted per field: a damaged field falls back to empty.
const list = <T>() => z.array(z.custom<T>()).catch([]);
const savedSchema = z.object({
  bookings: list<Booking>(),
  clients: list<Client>(),
  services: list<Service>(),
  waitlist: list<NewWaitlistEntry>(),
  queue: z.array(z.custom<QueueEntry>()).optional().catch(undefined),
  settings: settingsSchema.optional().catch(undefined),
});

const KEY = "daily-grind:mock:v1";
const empty = (): Overlay => ({
  bookings: [],
  clients: [],
  services: [],
  waitlist: [],
});

const hasStorage = () =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

/** On the server (no window) this is always empty, so reads return the seed data. */
export function readOverlay(): Overlay {
  if (!hasStorage()) return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty();
    const { queue, settings, ...lists } = savedSchema.parse(JSON.parse(raw));
    return { ...lists, ...(queue && { queue }), ...(settings && { settings }) };
  } catch (error) {
    console.warn("Ignoring unreadable saved mock data.", error);
    return empty();
  }
}

export function writeOverlay(overlay: Overlay): void {
  if (!hasStorage())
    throw new Error("Mock data can only be changed in the browser.");
  window.localStorage.setItem(KEY, JSON.stringify(overlay));
}

/** Seed items first, then saved changes replace them by id or add new ones. */
export function mergeById<T extends { id: string }>(
  base: T[],
  changes: T[],
): T[] {
  const byId = new Map(base.map((item) => [item.id, item]));
  for (const item of changes) byId.set(item.id, item);
  return [...byId.values()];
}

/** Put `item` into `list` by id: replace when present, append when new. */
export const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
