// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { addDays, minutesOf } from "@/lib/format";
import type { NewTimeOff } from "@/lib/types";
import { bookingMethods } from "./bookings";
import type { Ctx } from "./context";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";
import { timeOffMethods } from "./timeOff";

const TODAY = "2027-01-05"; // a Tuesday
const DAY = "2027-01-08"; // a Friday: every barber works
const now = () => new Date(`${TODAY}T10:00:00+08:00`);

let db: Db;
let ctx: Ctx;
beforeAll(async () => {
  db = await createTestDb();
  ctx = { db, now, isOwner: true };
});
beforeEach(() => resetTestDb(db));

const methods = () => timeOffMethods(ctx);
const off = (patch: Partial<NewTimeOff> = {}): NewTimeOff => ({
  barberId: "rico",
  from: DAY,
  to: DAY,
  ...patch,
});
const addBooking = (
  id: string,
  barberId: string,
  time: string,
  patch: Partial<typeof t.bookings.$inferInsert> = {},
) =>
  db.insert(t.bookings).values({
    id,
    barberId,
    serviceId: "regular-haircut",
    date: DAY,
    startMin: minutesOf(time),
    durationMin: 30,
    price: 100,
    status: "confirmed",
    customerName: "Test",
    phone: "09170000001",
    ...patch,
  });
const barberOf = async (id: string) =>
  (await bookingMethods(ctx).getBooking(id))?.barberId;
const kinds = async () =>
  (await db.select().from(t.messages).orderBy(t.messages.id)).map(
    (m) => m.kind,
  );

describe("addTimeOff", () => {
  it("moves who it can, asks the rest to pick a new time, and the preview says the same", async () => {
    await addBooking("movable", "rico", "10:00");
    // Only Rico does hair design.
    await addBooking("stuck", "rico", "11:00", { serviceId: "hair-design" });
    await addBooking("cancelled", "rico", "15:00", { status: "cancelled" });
    await addBooking("other-barber", "jun", "10:00");

    const preview = await methods().previewTimeOff(off());
    expect(preview).toEqual({ moved: 1, toRebook: 1 });
    expect(await methods().listTimeOff()).toEqual([]);
    expect(await kinds()).toEqual([]);

    expect(await methods().addTimeOff(off({ reason: "Sick" }))).toEqual(
      preview,
    );
    // Jun is busy, so the first free barber takes it.
    expect(await barberOf("movable")).toBe("mark");
    expect(await barberOf("stuck")).toBe("rico");
    expect(await kinds()).toEqual(["barber-changed", "pick-new-time"]);
    expect(await methods().listTimeOff()).toMatchObject([
      { barberId: "rico", date: DAY, reason: "Sick" },
    ]);

    // Again, now as part of a longer range: nobody is texted twice.
    expect(await methods().addTimeOff(off({ to: addDays(DAY, 1) }))).toEqual({
      moved: 0,
      toRebook: 0,
    });
    expect(await kinds()).toHaveLength(2);
    expect(await methods().listTimeOff()).toHaveLength(2);
  });

  it("only moves a booking when its whole length fits", async () => {
    await db
      .insert(t.timeOff)
      .values(["mark", "paolo"].map((barberId) => ({ barberId, date: DAY })));
    await addBooking("first", "rico", "10:00", { durationMin: 50 });
    await addBooking("second", "rico", "11:00");
    // Jun is free from 10:30, so only the second one fits.
    await addBooking("jun", "jun", "09:30");
    await addBooking("jun-2", "jun", "10:00");
    expect(await methods().addTimeOff(off())).toEqual({
      moved: 1,
      toRebook: 1,
    });
    expect(await barberOf("second")).toBe("jun");
  });

  it("counts earlier moves of the same plan", async () => {
    await db.insert(t.timeOff).values({ barberId: "paolo", date: DAY });
    // Two services, two free barbers: the lighter day goes first, then the other one.
    await addBooking("a", "rico", "10:00");
    await addBooking("b", "rico", "10:30");
    await methods().addTimeOff(off());
    expect(await barberOf("a")).toBe("jun");
    expect(await barberOf("b")).toBe("mark");
  });

  it("asks everyone to pick a new time when the shop closes", async () => {
    await addBooking("a", "jun", "10:00");
    await addBooking("b", "mark", "11:00");
    expect(await methods().addTimeOff(off({ barberId: "shop" }))).toEqual({
      moved: 0,
      toRebook: 2,
    });
    expect(await kinds()).toEqual(["pick-new-time", "pick-new-time"]);
  });

  it("leaves today's bookings that already started alone", async () => {
    await addBooking("started", "jun", "10:00", { date: TODAY });
    await addBooking("later", "jun", "15:00", { date: TODAY });
    expect(
      await methods().addTimeOff(
        off({ barberId: "jun", from: TODAY, to: TODAY }),
      ),
    ).toEqual({ moved: 1, toRebook: 0 });
    expect(await barberOf("started")).toBe("jun");
  });

  it("refuses bad ranges and barbers", async () => {
    for (const [patch, code] of [
      [{ from: addDays(TODAY, -1) }, "invalid"],
      [{ from: addDays(DAY, 1) }, "invalid"],
      [{ to: addDays(DAY, 62) }, "invalid"],
      [{ barberId: "nope" }, "not-found"],
    ] as const) {
      await expect(methods().addTimeOff(off(patch))).rejects.toMatchObject({
        code,
      });
      await expect(methods().previewTimeOff(off(patch))).rejects.toMatchObject({
        code,
      });
    }
    await methods().addTimeOff(off({ to: addDays(DAY, 61) }));
    expect(await methods().listTimeOff()).toHaveLength(62);
  });
});

describe("removeTimeOff", () => {
  it("opens the day again and tells the waitlist", async () => {
    await methods().addTimeOff(off({ barberId: "shop" }));
    await db.insert(t.waitlist).values({
      serviceId: "fade",
      barberId: "jun",
      date: DAY,
      fullName: "Test",
      phone: "09180000001",
    });
    const [day] = await methods().listTimeOff();
    await methods().removeTimeOff(day?.id ?? 0);
    expect(await methods().listTimeOff()).toEqual([]);
    expect(await kinds()).toEqual(["waitlist"]);
    await expect(methods().removeTimeOff(day?.id ?? 0)).rejects.toMatchObject({
      code: "not-found",
    });
    await expect(methods().removeTimeOff(1.5)).rejects.toMatchObject({
      code: "invalid",
    });
  });
});
