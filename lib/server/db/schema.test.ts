// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { type Db, isOverlapError } from "./client";
import { bookings } from "./schema";
import { seedDemo } from "./seed";
import { createTestDb, resetTestDb } from "./testing";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(() => resetTestDb(db));

const row = {
  serviceId: "fade",
  barberId: "jun",
  date: "2027-01-08",
  durationMin: 40,
  price: 100,
  status: "confirmed" as const,
  customerName: "Test Guest",
  phone: "09171234567",
};

describe("database rules", () => {
  it("refuses overlapping bookings for one barber, but not back to back, other barbers or cancelled ones", async () => {
    await db.insert(bookings).values({ ...row, id: "a", startMin: 600 });
    const overlap = await db
      .insert(bookings)
      .values({ ...row, id: "b", startMin: 630 })
      .then(
        () => undefined,
        (error: unknown) => error,
      );
    expect(isOverlapError(overlap)).toBe(true);
    await db.insert(bookings).values([
      { ...row, id: "c", startMin: 640 },
      { ...row, id: "d", startMin: 600, barberId: "mark" },
      { ...row, id: "e", startMin: 600, status: "cancelled" },
    ]);
    expect(await db.select().from(bookings)).toHaveLength(4);
  });

  it("accepts the demo data", async () => {
    await seedDemo(db, new Date("2026-12-20T10:00:00+08:00"));
    expect((await db.select().from(bookings)).length).toBeGreaterThan(300);
  });
});
