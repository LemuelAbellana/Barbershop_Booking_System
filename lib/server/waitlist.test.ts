// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { addDays } from "@/lib/format";
import type { NewWaitlistEntry } from "@/lib/types";
import { bookingMethods } from "./bookings";
import type { Ctx } from "./context";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";
import { offerToWaitlist, waitlistMethods } from "./waitlist";

const TODAY = "2027-01-05"; // a Tuesday
const DAY = "2027-01-08"; // a Friday: every barber works
const now = () => new Date(`${TODAY}T10:00:00+08:00`);

let db: Db;
let ctx: Ctx;
beforeAll(async () => {
  db = await createTestDb();
  ctx = { db, now, isOwner: false };
});
beforeEach(() => resetTestDb(db));

const join = (patch: Partial<NewWaitlistEntry> = {}) =>
  waitlistMethods(ctx).joinWaitlist({
    serviceId: "regular-haircut",
    barberId: "any",
    date: DAY,
    fullName: "Waiting Guest",
    phone: "0918 000 0001",
    ...patch,
  });
/** Someone who joined earlier, while the day was still full. */
const wait = (patch: Partial<typeof t.waitlist.$inferInsert> = {}) =>
  db.insert(t.waitlist).values({
    serviceId: "regular-haircut",
    barberId: "any",
    date: DAY,
    fullName: "Waiting Guest",
    phone: "09180000001",
    ...patch,
  });
const fillJun = (date = DAY) =>
  db.insert(t.timeOff).values({ barberId: "jun", date });
const book = (time: string, phone: string) =>
  bookingMethods(ctx).createBooking({
    serviceId: "regular-haircut",
    barberId: "jun",
    date: DAY,
    time,
    fullName: "Test Guest",
    phone,
  });
const offers = async () =>
  (await db.select().from(t.messages)).filter((m) => m.kind === "waitlist");

describe("joinWaitlist", () => {
  it("saves an entry once, however the number is typed", async () => {
    await fillJun();
    await join({ barberId: "jun" });
    await join({ barberId: "jun", phone: "+639180000001" });
    expect(await db.select().from(t.waitlist)).toMatchObject([
      { phone: "09180000001", date: DAY },
    ]);
  });

  it("refuses bad days, services and barbers", async () => {
    for (const [patch, code] of [
      [{ date: addDays(TODAY, -1) }, "invalid"],
      [{ date: addDays(TODAY, 63) }, "invalid"],
      [{ serviceId: "nope" }, "not-found"],
      [{ barberId: "nope" }, "not-found"],
      [{ phone: "1" }, "invalid"],
    ] as const)
      await expect(join(patch)).rejects.toMatchObject({ code });
    await fillJun(TODAY);
    await join({ date: TODAY, barberId: "jun" });
    expect(await db.select().from(t.waitlist)).toHaveLength(1);
  });

  it("refuses while that day still has free times", async () => {
    await expect(join({ barberId: "jun" })).rejects.toThrow(/free times/);
    await fillJun();
    await join({ barberId: "jun" });
    expect(await db.select().from(t.waitlist)).toHaveLength(1);
  });
});

describe("offers", () => {
  it("texts a cancelled time once, with the time filled in", async () => {
    const booking = await book("10:00", "09170000001");
    await wait();
    await wait({ phone: "09180000002", barberId: "mark" });
    await bookingMethods(ctx).cancelBooking(booking.id);
    await bookingMethods(ctx).cancelBooking(booking.id);
    await offerToWaitlist(db, now(), DAY, booking);
    const sent = await offers();
    expect(sent).toMatchObject([{ phone: "09180000001" }]);
    expect(sent[0]?.body).toContain("time=10%3A00");
  });

  it("offers the same time again when it opens up a second time", async () => {
    await wait();
    const first = await book("10:00", "09170000001");
    await bookingMethods(ctx).cancelBooking(first.id);
    const later = { ...ctx, now: () => new Date(now().getTime() + 60_000) };
    const second = await book("10:00", "09170000002");
    await bookingMethods(later).cancelBooking(second.id);
    expect(await offers()).toHaveLength(2);
  });

  it("drops an unsent offer when that person books", async () => {
    const booking = await book("10:00", "09170000001");
    await wait();
    await bookingMethods(ctx).cancelBooking(booking.id);
    expect(await offers()).toHaveLength(1);
    await book("11:00", "09180000001");
    expect(await offers()).toHaveLength(0);
  });

  it("texts a phone once per freed time, however many entries it has", async () => {
    const first = await book("10:00", "09170000001");
    const second = await book("11:00", "09170000002");
    await wait();
    await wait({ serviceId: "fade" });
    await wait({ barberId: "jun" });
    await bookingMethods(ctx).cancelBooking(first.id);
    expect(await offers()).toHaveLength(1);
    await bookingMethods(ctx).cancelBooking(second.id);
    expect(await offers()).toHaveLength(2);
  });

  it("offers the old time when a booking moves", async () => {
    const booking = await book("10:00", "09170000001");
    await wait({ barberId: "jun" });
    await bookingMethods(ctx).rescheduleBooking(booking.id, {
      barberId: "jun",
      date: addDays(DAY, 1),
      time: "10:00",
    });
    expect((await offers())[0]?.body).toContain("barber=jun");
  });

  it("leaves the time out when the freed one is too short, and stays silent when nothing fits", async () => {
    // Jun: 10:30 is taken, so 10:00 fits a 30 minute cut but not the 50 minute one.
    const first = await book("10:00", "09170000001");
    await book("10:30", "09170000002");
    await wait({ barberId: "jun", serviceId: "haircut-beard" });
    await bookingMethods(ctx).cancelBooking(first.id);
    const [offer] = await offers();
    expect(offer?.body).toContain("/book?");
    expect(offer?.body).not.toContain("time=");

    await db.insert(t.timeOff).values({ barberId: "jun", date: DAY });
    await offerToWaitlist(db, now(), DAY, { barberId: "jun", time: "15:00" });
    expect(await offers()).toHaveLength(1);
  });

  it("never texts about a day that has passed", async () => {
    await db.insert(t.waitlist).values({
      serviceId: "fade",
      barberId: "any",
      date: addDays(TODAY, -1),
      fullName: "Test",
      phone: "09180000001",
    });
    await offerToWaitlist(db, now(), addDays(TODAY, -1), { barberId: "shop" });
    expect(await offers()).toHaveLength(0);
  });
});
