import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextFreeSlot } from "@/lib/booking/slots";
import { addDays } from "@/lib/format";
import { BookingError } from "../source";
import { createMockSource } from "./index";
import { seedFor } from "./seed";

const TODAY = "2026-12-20"; // a Sunday
const source = createMockSource({
  now: () => new Date(`${TODAY}T10:00:00+08:00`),
});
const guest = { fullName: "Test Guest", phone: "0917 123 4567" };

async function firstFree(serviceId = "regular-haircut", barberId = "any") {
  const days = await source.getAvailability({
    serviceId,
    barberId,
    from: TODAY,
    days: 14,
  });
  const slot = nextFreeSlot(days);
  if (!slot) throw new Error("no free slot in the seed");
  return slot;
}

beforeEach(() => window.localStorage.clear());

describe("bookings", () => {
  it("creates a booking that can be read back and removes the slot", async () => {
    const slot = await firstFree();
    const booking = await source.createBooking({
      ...guest,
      serviceId: "regular-haircut",
      barberId: "any",
      date: slot.date,
      time: slot.time,
    });
    expect(booking.status).toBe("confirmed");
    expect(booking.barberId).not.toBe("any");
    expect(await source.getBooking(booking.id)).toEqual(booking);
    expect(window.localStorage.getItem("daily-grind:mock:v1")).toContain(
      booking.id,
    );

    const days = await source.getAvailability({
      serviceId: "regular-haircut",
      barberId: booking.barberId,
      from: slot.date,
      days: 1,
    });
    expect(days[0]?.slots.find((s) => s.time === slot.time)).toBeUndefined();
  });

  it("rejects a second booking for a slot that is gone", async () => {
    const slot = await firstFree("regular-haircut", "jun");
    const input = {
      ...guest,
      serviceId: "regular-haircut",
      barberId: "jun",
      date: slot.date,
      time: slot.time,
    };
    await source.createBooking(input);
    await expect(source.createBooking(input)).rejects.toMatchObject({
      code: "slot-taken",
    });
  });

  it("rejects invalid details", async () => {
    const slot = await firstFree();
    await expect(
      source.createBooking({
        fullName: "",
        phone: "123",
        serviceId: "fade",
        barberId: "any",
        date: slot.date,
        time: slot.time,
      }),
    ).rejects.toBeInstanceOf(BookingError);
  });

  it("reschedules to another free slot and frees the old one", async () => {
    const slot = await firstFree("regular-haircut", "jun");
    const booking = await source.createBooking({
      ...guest,
      serviceId: "regular-haircut",
      barberId: "jun",
      date: slot.date,
      time: slot.time,
    });
    const days = await source.getAvailability({
      serviceId: "regular-haircut",
      barberId: "jun",
      from: slot.date,
      days: 14,
    });
    const target = nextFreeSlot(days);
    if (!target) throw new Error("no second slot");
    const moved = await source.rescheduleBooking(booking.id, target);
    expect(moved).toMatchObject({
      date: target.date,
      time: target.time,
      status: "confirmed",
    });
    const after = await source.getAvailability({
      serviceId: "regular-haircut",
      barberId: "jun",
      from: slot.date,
      days: 1,
    });
    expect(after[0]?.slots.some((s) => s.time === slot.time)).toBe(true);
  });

  it("cancels a booking and frees the slot", async () => {
    const slot = await firstFree("regular-haircut", "mark");
    const booking = await source.createBooking({
      ...guest,
      serviceId: "regular-haircut",
      barberId: "mark",
      date: slot.date,
      time: slot.time,
    });
    expect((await source.cancelBooking(booking.id)).status).toBe("cancelled");
    expect((await source.getBooking(booking.id))?.status).toBe("cancelled");
    const days = await source.getAvailability({
      serviceId: "regular-haircut",
      barberId: "mark",
      from: slot.date,
      days: 1,
    });
    expect(days[0]?.slots.some((s) => s.time === slot.time)).toBe(true);
  });

  it("walks a booking through Arrived and Done", async () => {
    const [first] = await source.listAppointments({ from: TODAY, to: TODAY });
    if (!first) throw new Error("no booking today");
    expect((await source.updateBookingStatus(first.id, "arrived")).status).toBe(
      "arrived",
    );
    expect((await source.updateBookingStatus(first.id, "done")).status).toBe(
      "done",
    );
  });

  it("returns not-found for an unknown booking", async () => {
    expect(await source.getBooking("nope")).toBeNull();
    await expect(source.cancelBooking("nope")).rejects.toMatchObject({
      code: "not-found",
    });
  });
});

describe("stale or damaged requests", () => {
  // Yesterday is seeded about 65% full, so try several times to hit a free one.
  const PAST_TIMES = ["10:00", "11:00", "12:30", "14:00", "15:30", "17:00"];
  const input = (date: string, time: string, barberId = "jun") => ({
    ...guest,
    serviceId: "regular-haircut",
    barberId,
    date,
    time,
  });

  it("refuses to book a date before today or a time already gone", async () => {
    for (const time of PAST_TIMES) {
      await expect(
        source.createBooking(input(addDays(TODAY, -1), time, "any")),
      ).rejects.toMatchObject({ code: "slot-taken" });
    }
    await expect(
      source.createBooking(input(TODAY, "10:00")),
    ).rejects.toMatchObject({ code: "slot-taken" });
  });

  it("refuses to move a booking to a past date", async () => {
    const slot = await firstFree("regular-haircut", "jun");
    const booking = await source.createBooking(input(slot.date, slot.time));
    for (const time of PAST_TIMES) {
      await expect(
        source.rescheduleBooking(booking.id, {
          barberId: "any",
          date: addDays(TODAY, -1),
          time,
        }),
      ).rejects.toMatchObject({ code: "slot-taken" });
    }
  });

  it("offers a booking's own slot back when it is excluded", async () => {
    const slot = await firstFree("regular-haircut", "jun");
    const booking = await source.createBooking(input(slot.date, slot.time));
    const ask = (excludeBookingId?: string) =>
      source.getAvailability({
        serviceId: "regular-haircut",
        barberId: "jun",
        from: slot.date,
        days: 1,
        ...(excludeBookingId ? { excludeBookingId } : {}),
      });
    expect((await ask())[0]?.slots.some((s) => s.time === slot.time)).toBe(
      false,
    );
    expect(
      (await ask(booking.id))[0]?.slots.some((s) => s.time === slot.time),
    ).toBe(true);
  });

  it("reads past saved data with a null list in it", async () => {
    window.localStorage.setItem(
      "daily-grind:mock:v1",
      JSON.stringify({ bookings: null, clients: "x", settings: 5 }),
    );
    expect(await source.getBooking("nope")).toBeNull();
    expect((await source.getSettings()).hours).toHaveLength(7);
    const slot = await firstFree();
    await expect(
      source.createBooking(input(slot.date, slot.time, "any")),
    ).resolves.toMatchObject({ status: "confirmed" });
  });

  it("lets every barber do a service added in admin", async () => {
    const [fade] = (await source.getServices()).filter((s) => s.id === "fade");
    if (!fade) throw new Error("no fade");
    const added = await source.saveService({
      ...fade,
      id: undefined,
      name: "Taper",
    });
    const slot = await firstFree(added.id, "mark");
    await expect(
      source.createBooking({
        ...guest,
        serviceId: added.id,
        barberId: "mark",
        date: slot.date,
        time: slot.time,
      }),
    ).resolves.toMatchObject({ barberId: "mark" });
  });

  it("rejects a client note over 300 characters", async () => {
    const [client] = await source.listClients();
    if (!client) throw new Error("no clients");
    await expect(
      source.setClientNote(client.id, "A".repeat(301)),
    ).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("blocked clients", () => {
  it("can't book, matched by phone however it is typed", async () => {
    const blocked = (await source.listClients()).find((c) => c.isBlocked);
    if (!blocked) throw new Error("no blocked client");
    const slot = await firstFree();
    const typed = `+63 ${blocked.phone.slice(1, 4)} ${blocked.phone.slice(4, 7)} ${blocked.phone.slice(7)}`;
    await expect(
      source.createBooking({
        fullName: "Someone Else",
        phone: typed,
        serviceId: "fade",
        barberId: "any",
        date: slot.date,
        time: slot.time,
      }),
    ).rejects.toMatchObject({ code: "blocked" });
  });

  it("is blocked after the toggle, and can book again once unblocked", async () => {
    const slot = await firstFree();
    const input = {
      ...guest,
      serviceId: "fade",
      barberId: "any",
      date: slot.date,
      time: slot.time,
    };
    const first = await source.createBooking(input);
    await source.setClientBlocked(first.clientId, true);
    await expect(source.createBooking(input)).rejects.toMatchObject({
      code: "blocked",
    });
    await source.setClientBlocked(first.clientId, false);
    const next = await firstFree("fade");
    await expect(
      source.createBooking({ ...input, date: next.date, time: next.time }),
    ).resolves.toMatchObject({
      clientId: first.clientId,
    });
  });
});

describe("admin edits", () => {
  it("saves a service price and a new service", async () => {
    const [fade] = (await source.getServices()).filter((s) => s.id === "fade");
    if (!fade) throw new Error("no fade");
    await source.saveService({ ...fade, price: 150 });
    expect(
      (await source.getServices()).find((s) => s.id === "fade")?.price,
    ).toBe(150);
    const added = await source.saveService({
      ...fade,
      id: undefined,
      name: "Taper",
      price: 120,
    });
    expect((await source.getServices()).some((s) => s.id === added.id)).toBe(
      true,
    );
  });

  it("updates opening hours and uses them for slots", async () => {
    const { hours } = await source.getSettings();
    await source.updateSettings({
      hours: hours.map((h) =>
        h.day === 6 ? { day: 6, closed: true as const } : h,
      ),
    });
    const days = await source.getAvailability({
      serviceId: "fade",
      barberId: "any",
      from: addDays(TODAY, 6),
      days: 1,
    });
    expect(days[0]?.status).toBe("closed");
  });

  it("keeps a client note and joins the walk-in queue", async () => {
    const [client] = await source.listClients();
    if (!client) throw new Error("no clients");
    expect(
      (await source.setClientNote(client.id, "Likes a short back")).note,
    ).toBe("Likes a short back");
    const entry = await source.joinQueue({
      name: "Tony B.",
      serviceId: "fade",
    });
    expect(await source.getQueue()).toHaveLength(4);
    await source.removeFromQueue(entry.id);
    expect(await source.getQueue()).toHaveLength(3);
  });
});

describe("on the server", () => {
  it("reads the seed data and refuses writes", async () => {
    vi.stubGlobal("window", undefined);
    try {
      expect(await source.getServices()).toHaveLength(6);
      await expect(
        source.cancelBooking(seedFor(TODAY).bookings[0]?.id ?? ""),
      ).rejects.toThrow("browser");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
