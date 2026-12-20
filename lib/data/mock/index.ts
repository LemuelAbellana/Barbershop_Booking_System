import type { DataSource } from "../source";
import { adminMethods } from "./admin";
import { bookingMethods } from "./bookings";
import { type MockOptions, createContext } from "./context";

export type { MockOptions };

/** In-memory data for Phase 1. Browser changes persist to localStorage; on the server reads return the seed. */
export function createMockSource(options: MockOptions = {}): DataSource {
  const ctx = createContext(options);
  return {
    ...bookingMethods(ctx),
    ...adminMethods(ctx),
    getBarbers: () => ctx.read((s) => s.barbers),
    getBarber: (slug) =>
      ctx.read((s) => s.barbers.find((b) => b.slug === slug) ?? null),
    getReviews: () => ctx.read((s) => s.seed.reviews),
  };
}
