import { describe, expect, it } from "vitest";
import { shop } from "@/config/shop";
import { getAvailability } from "@/lib/booking/slots";
import type {
  Barber,
  Booking,
  DayAvailability,
  Service,
  TimeOff,
} from "@/lib/types";

const SAT = "2026-12-26"; // a Saturday: open 09:00 to 20:00
const SUN = "2026-12-27"; // open 10:00 to 18:00
const earlier = new Date("2026-12-20T00:00:00+08:00");

const service = (durationMin: number, id = "cut"): Service => ({
  id,
  name: id,
  category: "Haircuts",
  description: "",
  price: 100,
  durationMin,
  isPopular: false,
  depositRequired: false,
});
const barber = (id: string, over: Partial<Barber> = {}): Barber => ({
  id,
  slug: id,
  name: id,
  specialty: "",
  bio: "",
  rating: 5,
  reviewCount: 1,
  daysOff: [],
  lunchStart: "12:00",
  serviceIds: ["cut", "long"],
  ...over,
});
const booking = (over: Partial<Booking>): Booking => ({
  id: "b1",
  serviceId: "cut",
  barberId: "a",
  date: SAT,
  time: "10:00",
  durationMin: 30,
  price: 100,
  status: "confirmed",
  clientId: "c1",
  customerName: "Test",
  phone: "09170000001",
  createdAt: "2026-12-01T00:00:00Z",
  ...over,
});

const A = barber("a");
const B = barber("b", { lunchStart: "12:30" });

function day(
  over: {
    svc?: Service;
    barbers?: Barber[];
    barberId?: string;
    bookings?: Booking[];
    timeOff?: TimeOff[];
    date?: string;
    now?: Date;
    excludeBookingId?: string;
  } = {},
) {
  const [result] = getAvailability({
    service: over.svc ?? service(30),
    barbers: over.barbers ?? [A, B],
    hours: shop.hours,
    bookings: over.bookings ?? [],
    timeOff: over.timeOff ?? [],
    barberId: over.barberId ?? "any",
    from: over.date ?? SAT,
    days: 1,
    now: over.now ?? earlier,
    ...(over.excludeBookingId
      ? { excludeBookingId: over.excludeBookingId }
      : {}),
  });
  if (!result) throw new Error("no day returned");
  return result;
}
const times = (d: DayAvailability) => d.slots.map((s) => s.time);

describe("getAvailability", () => {
  it("offers no slots on a date before today", () => {
    const d = day({
      date: "2026-12-19",
      now: new Date("2026-12-20T10:00:00+08:00"),
    });
    expect(d.slots).toEqual([]);
    expect(d.status).toBe("full");
  });

  it("leaves the excluded booking out of the busy list", () => {
    const bookings = [booking({ id: "mine", barberId: "a", time: "10:00" })];
    expect(times(day({ barberId: "a", bookings }))).not.toContain("10:00");
    expect(
      times(day({ barberId: "a", bookings, excludeBookingId: "mine" })),
    ).toContain("10:00");
  });

  it("starts at opening time and ends so the service finishes by closing", () => {
    const t = times(day({ barberId: "a" }));
    expect(t[0]).toBe("09:00");
    expect(t.at(-1)).toBe("19:30");
    expect(times(day({ barberId: "a", date: SUN }))[0]).toBe("10:00");
  });

  it("uses the service length to decide the last start", () => {
    expect(times(day({ barberId: "a", svc: service(50) })).at(-1)).toBe(
      "19:00",
    );
  });

  it("hides slots that overlap the barber's lunch break", () => {
    const t = times(day({ barberId: "a" }));
    expect(t).toContain("11:30");
    expect(t).not.toContain("12:00");
    expect(t).not.toContain("12:30");
    expect(t).toContain("13:00");
    expect(times(day({ barberId: "a", svc: service(50) }))).not.toContain(
      "11:30",
    );
  });

  it("hides slots taken by an existing booking, including a long one", () => {
    const t = times(
      day({
        barberId: "a",
        bookings: [booking({ time: "10:00", durationMin: 40 })],
      }),
    );
    expect(t).toContain("09:30");
    expect(t).not.toContain("10:00");
    expect(t).not.toContain("10:30");
    expect(t).toContain("11:00");
  });

  it("ignores cancelled bookings", () => {
    const t = times(
      day({ barberId: "a", bookings: [booking({ status: "cancelled" })] }),
    );
    expect(t).toContain("10:00");
  });

  it("drops times that have already passed today", () => {
    const now = new Date("2026-12-26T10:10:00+08:00");
    const t = times(day({ barberId: "a", now }));
    expect(t[0]).toBe("10:30");
    expect(t).not.toContain("10:00");
  });

  it("lists every free barber for 'any barber'", () => {
    const d = day({ bookings: [booking({ barberId: "a", time: "10:00" })] });
    const ten = d.slots.find((s) => s.time === "10:00");
    expect(ten?.barberIds).toEqual(["b"]);
    expect(d.slots.find((s) => s.time === "09:00")?.barberIds).toEqual([
      "a",
      "b",
    ]);
  });

  it("shows a slot with 'any barber' when only one barber is free for it", () => {
    // a is at lunch 12:00-13:00, b is at lunch 12:30-13:30
    const d = day();
    expect(d.slots.find((s) => s.time === "12:00")?.barberIds).toEqual(["b"]);
    expect(d.slots.find((s) => s.time === "13:00")?.barberIds).toEqual(["a"]);
  });

  it("skips barbers on their day off", () => {
    const off = barber("a", { daysOff: [6] });
    expect(day({ barbers: [off, B], barberId: "a" }).status).toBe("full");
    expect(
      day({ barbers: [off, B] }).slots.every((s) => s.barberIds.join() === "b"),
    ).toBe(true);
  });

  it("skips barbers who don't do the service", () => {
    const rico = barber("b", { serviceIds: ["cut", "long", "design"] });
    const d = day({ svc: service(20, "design"), barbers: [A, rico] });
    expect(d.slots.every((s) => s.barberIds.join() === "b")).toBe(true);
  });

  it("marks a day with no slot left as full", () => {
    const all: Booking[] = [];
    for (const id of ["a", "b"]) {
      for (let m = 9 * 60; m < 20 * 60; m += 30) {
        const time = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
        all.push(booking({ id: `${id}${time}`, barberId: id, time }));
      }
    }
    const d = day({ bookings: all });
    expect(d.status).toBe("full");
    expect(d.slots).toEqual([]);
  });

  it("hides a barber on a day off and closes the day when the shop is off", () => {
    const off = (barberId: string): TimeOff => ({ id: 1, barberId, date: SAT });
    const ids = new Set(
      day({ timeOff: [off("a")] })?.slots.flatMap((s) => s.barberIds),
    );
    expect([...ids]).toEqual(["b"]);
    expect(day({ timeOff: [off("shop")] })?.status).toBe("closed");
  });

  it("marks a closed day", () => {
    const [d] = getAvailability({
      service: service(30),
      barbers: [A],
      hours: shop.hours.map((h) =>
        h.day === 6 ? { day: 6, closed: true as const } : h,
      ),
      bookings: [],
      timeOff: [],
      barberId: "any",
      from: SAT,
      days: 1,
      now: earlier,
    });
    expect(d?.status).toBe("closed");
  });

  it("returns one entry per day over the window", () => {
    const days = getAvailability({
      service: service(30),
      barbers: [A],
      hours: shop.hours,
      bookings: [],
      timeOff: [],
      barberId: "a",
      from: SAT,
      days: 14,
      now: earlier,
    });
    expect(days).toHaveLength(14);
    expect(days[1]?.date).toBe(SUN);
  });
});
