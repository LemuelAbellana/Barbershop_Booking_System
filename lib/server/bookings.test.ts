// @vitest-environment node
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { shop } from "@/config/shop";
import { BookingError } from "@/lib/data/source";
import { addDays } from "@/lib/format";
import type { BookingStatus, NewBooking } from "@/lib/types";
import { bookingMethods } from "./bookings";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";

const TODAY = "2027-01-05"; // a Tuesday
const DAY = "2027-01-08"; // a Friday: every barber works
const now = () => new Date(`${TODAY}T10:00:00+08:00`);

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(() => resetTestDb(db));

const source = () => bookingMethods({ db, now, isOwner: true });
const visitor = () => bookingMethods({ db, now, isOwner: false });
const input = (patch: Partial<NewBooking> = {}): NewBooking => ({
  fullName: "Test Guest",
  phone: "0917 123 4567",
  serviceId: "regular-haircut",
  barberId: "jun",
  date: DAY,
  time: "10:00",
  ...patch,
});
const phone = (n: number) => `0917000000${n}`;
const kinds = async () =>
  (await db.select().from(t.messages).orderBy(t.messages.id)).map(
    (m) => m.kind,
  );
const isFree = async (time: string, excludeBookingId?: string) => {
  const [day] = await source().getAvailability({
    serviceId: "regular-haircut",
    barberId: "jun",
    from: DAY,
    days: 1,
    ...(excludeBookingId ? { excludeBookingId } : {}),
  });
  return day?.slots.some((s) => s.time === time);
};
const clientBlock = async () =>
  (await db.select().from(t.clients))[0]?.blockedBy;

describe("createBooking", () => {
  it("saves the booking, takes the slot and texts a confirmation", async () => {
    await db.insert(t.waitlist).values([
      {
        serviceId: "fade",
        barberId: "any",
        date: DAY,
        fullName: "Test Guest",
        phone: "09171234567",
      },
      {
        serviceId: "fade",
        barberId: "any",
        date: DAY,
        fullName: "Someone Else",
        phone: phone(1),
      },
    ]);
    const booking = await source().createBooking(input({ email: "" }));
    expect(booking).toMatchObject({
      barberId: "jun",
      status: "confirmed",
      phone: "09171234567",
      price: 100,
      createdAt: now().toISOString(),
    });
    expect(await source().getBooking(booking.id)).toEqual(booking);
    expect(await isFree("10:00")).toBe(false);
    expect(await isFree("10:00", booking.id)).toBe(true);
    const [message] = await db.select().from(t.messages);
    expect(message?.body).toContain("booked with Jun");
    expect(message?.body).toContain(`/booking/${booking.id}`);
    const waiting = await db.select().from(t.waitlist);
    expect(waiting.map((w) => w.phone)).toEqual([phone(1)]);
  });

  it("keeps the name a returning client already has", async () => {
    const first = await source().createBooking(input());
    const second = await source().createBooking(
      input({ fullName: "Other Name", phone: "+639171234567", time: "11:00" }),
    );
    expect(second.clientId).toBe(first.clientId);
    expect(await db.select().from(t.clients)).toMatchObject([
      { name: "Test Guest" },
    ]);
  });

  it("gives one slot to one of two people who grab it at once", async () => {
    const results = await Promise.allSettled([
      source().createBooking(input({ phone: phone(1) })),
      source().createBooking(input({ phone: phone(2) })),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: "slot-taken" },
    });
    // Nothing of the loser stays behind.
    expect(await db.select().from(t.clients)).toHaveLength(1);
  });

  it("returns the first booking when the same request comes twice, but books a second person", async () => {
    const same = input({ barberId: "any" });
    const [first, second] = await Promise.all([
      source().createBooking(same),
      source().createBooking(same),
    ]);
    expect(second.id).toBe(first.id);
    const son = await source().createBooking({ ...same, fullName: "Test Son" });
    expect(son.id).not.toBe(first.id);
    expect(await kinds()).toEqual(["confirmation", "confirmation"]);
  });

  it("gives two people who ask for any barber a different one", async () => {
    const booked = await Promise.all(
      [1, 2].map((n) =>
        source().createBooking(input({ phone: phone(n), barberId: "any" })),
      ),
    );
    expect(new Set(booked.map((b) => b.barberId)).size).toBe(2);
  });

  it("tries again when the database refuses an overlap, and gives up after three times", async () => {
    const refusing = (times: number): Db => {
      let left = times;
      return new Proxy(db, {
        get: (target, key, receiver) =>
          key === "transaction" && left-- > 0
            ? () =>
                Promise.reject(Object.assign(new Error(), { code: "23P01" }))
            : Reflect.get(target, key, receiver),
      });
    };
    const book = (times: number) =>
      bookingMethods({
        db: refusing(times),
        now,
        isOwner: false,
      }).createBooking(input({ barberId: "any" }));
    await expect(book(3)).rejects.toMatchObject({ code: "slot-taken" });
    await expect(book(2)).resolves.toMatchObject({ status: "confirmed" });
  });

  it("refuses a blocked number however it is typed", async () => {
    await db.insert(t.clients).values({
      id: "c",
      name: "Test",
      phone: "09171234567",
      blockedBy: "owner",
    });
    await expect(
      source().createBooking(input({ phone: "+63 917 123 4567" })),
    ).rejects.toMatchObject({ code: "blocked" });
    await expect(
      source().createBooking(input({ phone: phone(1) })),
    ).resolves.toMatchObject({ status: "confirmed" });
  });

  it("stops one number from holding too many upcoming bookings", async () => {
    const max = shop.policies.maxUpcomingBookings;
    const booked = [];
    for (let i = 0; i < max; i++)
      booked.push(
        await source().createBooking(
          input({ date: addDays(DAY, i % 2), time: `1${i + 4}:00` }),
        ),
      );
    const extra = input({ time: "18:00" });
    await expect(source().createBooking(extra)).rejects.toMatchObject({
      code: "invalid",
    });
    await source().cancelBooking(booked[0]?.id ?? "");
    await expect(source().createBooking(extra)).resolves.toBeDefined();
  });

  it("refuses past times, far dates and bad details", async () => {
    const refuse = (patch: Partial<NewBooking>, code: string) =>
      expect(source().createBooking(input(patch))).rejects.toMatchObject({
        code,
      });
    await refuse({ date: addDays(TODAY, -1) }, "slot-taken");
    await refuse({ date: TODAY, time: "10:00" }, "slot-taken");
    await refuse({ time: "10:10" }, "slot-taken");
    await refuse({ date: addDays(TODAY, 63) }, "invalid");
    await refuse({ phone: "123" }, "invalid");
    await refuse({ serviceId: "nope" }, "not-found");
    await expect(
      source().createBooking(input({ date: addDays(TODAY, 62) })),
    ).resolves.toBeDefined();
  });
});

describe("what a visitor sees", () => {
  it("is their own details, never the client id", async () => {
    const slot = { barberId: "jun", date: DAY, time: "15:00" };
    const booked = await visitor().createBooking(input({ notes: "Short" }));
    const read = await visitor().getBooking(booked.id);
    const moved = await visitor().rescheduleBooking(booked.id, slot);
    const cancelled = await visitor().cancelBooking(booked.id);
    expect(read).toMatchObject({ phone: "09171234567", notes: "Short" });
    for (const reply of [booked, read, moved, cancelled])
      expect(reply).not.toHaveProperty("clientId");
    expect(await source().getBooking(booked.id)).toHaveProperty("clientId");
  });
});

describe("getBooking", () => {
  it("says when the client needs a new time because the barber is off", async () => {
    const { id } = await source().createBooking(input());
    expect(await visitor().getBooking(id)).not.toHaveProperty("needsNewTime");
    await db.insert(t.timeOff).values({ barberId: "jun", date: DAY });
    expect(await visitor().getBooking(id)).toMatchObject({
      needsNewTime: true,
    });
  });
});

describe("getAvailability", () => {
  it("checks what it is asked", async () => {
    const ask = { serviceId: "fade", barberId: "any", from: DAY, days: 62 };
    expect(await source().getAvailability(ask)).toHaveLength(62);
    for (const bad of [
      { days: 63 },
      { days: 0 },
      { days: 1.5 },
      { from: "2027-02-31" },
      { from: "9999-12-31" },
      { barberId: "" },
    ])
      await expect(
        source().getAvailability({ ...ask, ...bad }),
      ).rejects.toBeInstanceOf(BookingError);
  });
});

describe("rescheduleBooking", () => {
  it("moves to a free slot, frees the old one and texts once", async () => {
    const { id } = await source().createBooking(input());
    const to = { barberId: "jun", date: DAY, time: "15:00" };
    expect(await source().rescheduleBooking(id, to)).toMatchObject(to);
    await source().rescheduleBooking(id, to);
    await source().rescheduleBooking(id, { ...to, barberId: "any" });
    expect((await source().getBooking(id))?.barberId).toBe("jun");
    expect(await isFree("10:00")).toBe(true);
    expect(await kinds()).toEqual(["confirmation", "moved"]);
    // Back and forth again: the last text must match the booking.
    await source().rescheduleBooking(id, { ...to, time: "10:00" });
    expect(await kinds()).toHaveLength(3);
  });

  it("can shift into a time that overlaps its own old one", async () => {
    const { id } = await source().createBooking(
      input({ serviceId: "haircut-beard" }),
    );
    await expect(
      source().rescheduleBooking(id, {
        barberId: "jun",
        date: DAY,
        time: "10:30",
      }),
    ).resolves.toMatchObject({ time: "10:30", durationMin: 50 });
  });

  it("refuses a blocked client, who can still cancel, but not the owner", async () => {
    const { id } = await source().createBooking(input());
    await db.update(t.clients).set({ blockedBy: "owner" });
    const slot = { barberId: "jun", date: DAY, time: "15:00" };
    await expect(visitor().rescheduleBooking(id, slot)).rejects.toMatchObject({
      code: "blocked",
    });
    await expect(source().rescheduleBooking(id, slot)).resolves.toMatchObject(
      slot,
    );
    await expect(visitor().cancelBooking(id)).resolves.toMatchObject({
      status: "cancelled",
    });
  });

  it("refuses taken and past slots, and bookings that are over", async () => {
    const { id } = await source().createBooking(input());
    await source().createBooking(input({ phone: phone(1), time: "11:00" }));
    const move = (patch: object) =>
      source().rescheduleBooking(id, {
        barberId: "jun",
        date: DAY,
        time: "15:00",
        ...patch,
      });
    await expect(move({ time: "11:00" })).rejects.toMatchObject({
      code: "slot-taken",
    });
    await expect(
      move({ date: addDays(TODAY, -1), barberId: "any" }),
    ).rejects.toMatchObject({ code: "slot-taken" });
    await expect(move({ time: "nope" })).rejects.toMatchObject({
      code: "invalid",
    });
    const later = () => new Date(`${DAY}T10:00:00+08:00`);
    await expect(
      bookingMethods({ db, now: later, isOwner: false }).rescheduleBooking(id, {
        barberId: "jun",
        date: DAY,
        time: "15:00",
      }),
    ).rejects.toMatchObject({ code: "invalid" });
    await source().cancelBooking(id);
    await expect(move({})).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("cancelBooking", () => {
  it("frees the slot and texts once, also when pressed twice", async () => {
    const { id } = await source().createBooking(input());
    const [a, b] = await Promise.all([
      source().cancelBooking(id),
      source().cancelBooking(id),
    ]);
    expect([a.status, b.status]).toEqual(["cancelled", "cancelled"]);
    expect(await isFree("10:00")).toBe(true);
    expect(await kinds()).toEqual(["confirmation", "cancelled"]);
  });

  it("refuses unknown, started and finished bookings", async () => {
    await expect(source().cancelBooking("nope")).rejects.toMatchObject({
      code: "not-found",
    });
    expect(await source().getBooking("nope")).toBeNull();
    const { id } = await source().createBooking(input());
    const later = () => new Date(`${DAY}T10:00:00+08:00`);
    await expect(
      bookingMethods({ db, now: later, isOwner: false }).cancelBooking(id),
    ).rejects.toMatchObject({ code: "invalid" });
    await source().updateBookingStatus(id, "done");
    await expect(source().cancelBooking(id)).rejects.toMatchObject({
      code: "invalid",
    });
  });
});

describe("updateBookingStatus", () => {
  const pastNoShows = (n: number, last: BookingStatus = "confirmed") =>
    db.insert(t.bookings).values(
      Array.from({ length: n }, (_, i) => ({
        id: `past-${i}`,
        serviceId: "fade",
        barberId: "jun",
        clientId: "c",
        date: addDays(TODAY, -1),
        startMin: 600 + i * 60,
        durationMin: 40,
        price: 100,
        status: i === n - 1 ? last : ("no-show" as const),
        customerName: "Test",
        phone: phone(1),
      })),
    );
  const addClient = (blockedBy: "owner" | null = null) =>
    db
      .insert(t.clients)
      .values({ id: "c", name: "Test", phone: phone(1), blockedBy });

  it("blocks a client at the no-show limit and lifts it when undone", async () => {
    await addClient();
    await pastNoShows(3);
    expect(await clientBlock()).toBeNull();
    await source().updateBookingStatus("past-2", "no-show");
    expect(await clientBlock()).toBe("no-shows");
    await source().updateBookingStatus("past-2", "confirmed");
    expect(await clientBlock()).toBeNull();
  });

  it("does not block below the limit", async () => {
    await addClient();
    await pastNoShows(2);
    await source().updateBookingStatus("past-1", "no-show");
    expect(await clientBlock()).toBeNull();
  });

  it("never touches a block set by the owner", async () => {
    await addClient("owner");
    await pastNoShows(3);
    await source().updateBookingStatus("past-2", "no-show");
    expect(await clientBlock()).toBe("owner");
    await source().updateBookingStatus("past-2", "done");
    expect(await clientBlock()).toBe("owner");
  });

  it("frees the chair when a cut ends early or nobody shows up, until that is undone", async () => {
    const at = (time: string) =>
      bookingMethods({
        db,
        now: () => new Date(`${DAY}T${time}:00+08:00`),
        isOwner: true,
      });
    const { id } = await source().createBooking(
      input({ serviceId: "haircut-beard", time: "10:00" }),
    );
    expect(await isFree("10:30")).toBe(false);
    const done = await at("10:20").updateBookingStatus(id, "done");
    expect(done.durationMin).toBe(20);
    expect(await isFree("10:30")).toBe(true);

    // The service got longer since: this client still has the 50 minutes they booked.
    await db
      .update(t.services)
      .set({ durationMin: 90 })
      .where(eq(t.services.id, "haircut-beard"));
    const undone = await at("10:21").updateBookingStatus(id, "arrived");
    expect(undone.durationMin).toBe(50);
    await at("10:10").updateBookingStatus(id, "no-show");
    await source().createBooking(input({ time: "10:30", phone: phone(5) }));
    await expect(
      at("10:12").updateBookingStatus(id, "arrived"),
    ).rejects.toMatchObject({ code: "slot-taken" });
  });

  it("texts the client when the owner cancels, but not about a past booking", async () => {
    const { id } = await source().createBooking(input());
    await source().updateBookingStatus(id, "cancelled");
    await addClient();
    await pastNoShows(1);
    await source().updateBookingStatus("past-0", "cancelled");
    expect(await kinds()).toEqual(["confirmation", "cancelled"]);
  });

  it("brings a cancelled booking back only while its time is free", async () => {
    const { id } = await source().createBooking(input());
    await source().updateBookingStatus(id, "cancelled");
    await expect(
      source().updateBookingStatus(id, "confirmed"),
    ).resolves.toMatchObject({ status: "confirmed" });
    await source().updateBookingStatus(id, "cancelled");
    await source().createBooking(input({ phone: phone(2) }));
    await expect(
      source().updateBookingStatus(id, "confirmed"),
    ).rejects.toMatchObject({
      code: "slot-taken",
      message: expect.stringContaining("Another booking") as string,
    });
    await expect(
      source().updateBookingStatus(id, "gone" as BookingStatus),
    ).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("owner lists", () => {
  it("lists a range in order and counts each barber's day", async () => {
    const late = await source().createBooking(input({ time: "16:00" }));
    const early = await source().createBooking(input({ phone: phone(1) }));
    const mark = await source().createBooking(
      input({ phone: phone(2), barberId: "mark" }),
    );
    await source().updateBookingStatus(late.id, "no-show");
    await source().cancelBooking(mark.id);
    const list = (barberId?: string) =>
      source().listAppointments({
        from: TODAY,
        to: DAY,
        ...(barberId ? { barberId } : {}),
      });
    expect((await list("jun")).map((b) => b.id)).toEqual([early.id, late.id]);
    expect(await list()).toHaveLength(3);
    expect(await source().getBarberStats(DAY)).toEqual([
      { barberId: "jun", bookings: 2, revenue: 100, noShows: 1 },
      ...["mark", "rico", "paolo"].map((barberId) => ({
        barberId,
        bookings: 0,
        revenue: 0,
        noShows: 0,
      })),
    ]);
    await expect(
      source().listAppointments({ from: TODAY, to: addDays(TODAY, 62) }),
    ).rejects.toMatchObject({ code: "invalid" });
  });
});
