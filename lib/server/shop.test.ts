// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { ServiceInput } from "@/lib/types";
import { bookingMethods } from "./bookings";
import type { Db } from "./db/client";
import { messages, waitlist } from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";
import { queueMethods } from "./queue";
import { shopMethods } from "./shop";

let db: Db;
let shop: ReturnType<typeof shopMethods>;
beforeAll(async () => {
  db = await createTestDb();
  shop = shopMethods({
    db,
    now: () => new Date("2026-12-24T10:00:00+08:00"),
    isOwner: true,
  });
});
beforeEach(() => resetTestDb(db));

const EVERYONE = ["jun", "mark", "rico", "paolo"];
const taper = {
  name: "Taper",
  category: "Haircuts" as const,
  description: "A clean taper.",
  price: 120,
  durationMin: 30,
  isPopular: false,
  depositRequired: false,
};

describe("services", () => {
  const save = (patch: Partial<ServiceInput> = {}) =>
    shop.saveService({ ...taper, barberIds: EVERYONE, ...patch });
  const doing = async (id: string) =>
    (await shop.getBarbers())
      .filter((b) => b.serviceIds.includes(id))
      .map((b) => b.id);

  it("adds a service under its own id, for the chosen barbers", async () => {
    const first = await save();
    const second = await save({ barberIds: ["rico"] });
    expect(first).toEqual({ ...taper, id: "taper" });
    expect(second.id).toBe("taper-2");
    expect((await shop.getServices()).slice(-2)).toEqual([first, second]);
    expect((await doing("taper")).sort()).toEqual([...EVERYONE].sort());
    expect(await doing("taper-2")).toEqual(["rico"]);
  });

  it("changes who does a service, and leaves their other services alone", async () => {
    const before = await shop.getBarber("jun");
    await save({ id: "fade", barberIds: ["mark"] });
    expect(await doing("fade")).toEqual(["mark"]);
    expect((await shop.getBarber("jun"))?.serviceIds).toEqual(
      before?.serviceIds.filter((id) => id !== "fade"),
    );
    await save({ id: "fade", barberIds: ["mark", "jun"] });
    await save({ id: "fade", barberIds: ["mark", "jun"] });
    const ids = (await shop.getBarber("jun"))?.serviceIds ?? [];
    expect(ids.filter((id) => id === "fade")).toHaveLength(1);
    await expect(
      save({ id: "fade", barberIds: ["nobody"] }),
    ).rejects.toMatchObject({ code: "not-found" });
    await expect(save({ barberIds: [] })).rejects.toThrow(/at least one/);
  });

  it("replaces a service, and never creates one for an unknown id", async () => {
    const before = await shop.getServices();
    const saved = await save({ id: "fade", price: 150 });
    expect(saved).toEqual({ ...taper, id: "fade", price: 150 });
    await expect(save({ id: "nope" })).rejects.toMatchObject({
      code: "not-found",
    });
    const after = await shop.getServices();
    expect(after.map((s) => s.id)).toEqual(before.map((s) => s.id));
  });

  it("takes a deleted service off the menu but not away from its bookings", async () => {
    const now = () => new Date("2026-12-24T10:00:00+08:00");
    const booking = bookingMethods({ db, now, isOwner: false });
    const slot = { barberId: "jun", date: "2026-12-26", time: "10:00" };
    const guest = { fullName: "Test Guest", phone: "09170000001" };
    const { id } = await booking.createBooking({
      ...guest,
      ...slot,
      serviceId: "fade",
    });
    const waiting = { ...guest, barberId: "any", date: "2026-12-26" };
    await db.insert(waitlist).values([
      { ...waiting, serviceId: "fade" },
      { ...waiting, serviceId: "regular-haircut" },
    ]);

    const offer = (service: string) => ({
      kind: "waitlist" as const,
      phone: "09170000001",
      body: `Book: https://shop.test/book?service=${service}&barber=any`,
      dedupeKey: service,
    });
    await db
      .insert(messages)
      .values([offer("fade"), offer("fade-2"), offer("regular-haircut")]);

    await shop.deleteService("fade");
    expect(
      (await db.select().from(messages))
        .filter((m) => m.kind === "waitlist")
        .map((m) => m.dedupeKey),
    ).toEqual(["fade-2", "regular-haircut"]);
    expect(
      (await shop.getServices()).find((s) => s.id === "fade")?.isDeleted,
    ).toBe(true);
    expect(await db.select().from(waitlist)).toMatchObject([
      { serviceId: "regular-haircut" },
    ]);
    const missing = { code: "not-found" };
    await expect(shop.deleteService("fade")).rejects.toMatchObject(missing);
    await expect(save({ id: "fade" })).rejects.toMatchObject(missing);
    await expect(
      booking.createBooking({
        ...guest,
        ...slot,
        time: "15:00",
        serviceId: "fade",
      }),
    ).rejects.toMatchObject(missing);
    await expect(
      queueMethods({ db, now, isOwner: false }).joinQueue({
        name: "Tony",
        serviceId: "fade",
      }),
    ).rejects.toMatchObject(missing);
    // The client who already booked it can still pick another time.
    await expect(
      booking.rescheduleBooking(id, { ...slot, time: "15:00" }),
    ).resolves.toMatchObject({ time: "15:00", serviceId: "fade" });
  });

  it("keeps at least one service", async () => {
    const [last, ...rest] = await shop.getServices();
    for (const { id } of rest) await shop.deleteService(id);
    await expect(shop.deleteService(last?.id ?? "")).rejects.toThrow(
      /at least one/,
    );
  });

  it("refuses a price below zero", async () => {
    await expect(save({ price: -1 })).rejects.toMatchObject({
      code: "invalid",
      message: "Price can't be negative.",
    });
  });
});

it("finds a barber by address, and lists reviews newest first", async () => {
  expect((await shop.getBarber("jun"))?.name).toBe("Jun");
  expect(await shop.getBarber("nobody")).toBeNull();
  const dates = (await shop.getReviews()).map((r) => r.date);
  expect(dates.length).toBeGreaterThan(1);
  expect(dates).toEqual([...dates].sort().reverse());
});

describe("settings", () => {
  it("changes only what was sent and drops unknown keys", async () => {
    const before = await shop.getSettings();
    const patch = { cancellationHours: 5, id: 7, extra: "x" };
    expect(await shop.updateSettings(patch)).toEqual({
      ...before,
      cancellationHours: 5,
    });
    expect(await shop.getSettings()).toEqual({
      ...before,
      cancellationHours: 5,
    });
  });

  it("allows closing one day but not all of them", async () => {
    const { hours } = await shop.getSettings();
    const closed = hours.map(({ day }) => ({ day, closed: true as const }));
    await expect(shop.updateSettings({ hours: closed })).rejects.toMatchObject({
      code: "invalid",
    });
    const oneClosed = hours.map(
      (h) => closed.find((c) => c.day === 6 && c.day === h.day) ?? h,
    );
    expect((await shop.updateSettings({ hours: oneClosed })).hours).toEqual(
      oneClosed,
    );
  });
});
