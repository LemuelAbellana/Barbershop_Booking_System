import { createMockSource } from "./mock";
import type { DataSource } from "./source";

export { BookingError } from "./source";
export type { DataSource } from "./source";

/**
 * The single swap point: replace this line with a real backend that implements DataSource.
 * The fake delay lets loading states show; tests run with none.
 */
export const data: DataSource = createMockSource({
  latencyMs: process.env.NODE_ENV === "test" ? 0 : 300,
});
