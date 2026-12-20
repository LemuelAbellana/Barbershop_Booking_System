import { describe, expect, it } from "vitest";
import { shop } from "@/config/shop";
import {
  assignBarber,
  findFallbacks,
  groupByPeriod,
  isFreeCancellation,
  nextFreeSlot,
  openStatus,
} from "@/lib/booking/slots";
import type { Booking, DayAvailability } from "@/lib/types";

const SAT = "2026-12-26";
const SUN = "2026-12-27";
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

describe("helpers", () => {
  it("groups slots into morning, afternoon and evening, skipping empty groups", () => {
    const groups = groupByPeriod([
      { time: "09:00", barberIds: ["a"] },
      { time: "11:30", barberIds: ["a"] },
      { time: "12:00", barberIds: ["a"] },
      { time: "16:30", barberIds: ["a"] },
      { time: "17:00", barberIds: ["a"] },
    ]);
    expect(groups.map((g) => [g.period, g.slots.length])).toEqual([
      ["morning", 2],
      ["afternoon", 2],
      ["evening", 1],
    ]);
    expect(
      groupByPeriod([{ time: "09:00", barberIds: ["a"] }]).map((g) => g.period),
    ).toEqual(["morning"]);
  });

  it("finds the next free slot, for one barber or any", () => {
    const days: DayAvailability[] = [
      { date: SAT, status: "full", slots: [] },
      {
        date: SUN,
        status: "open",
        slots: [
          { time: "10:00", barberIds: ["b"] },
          { time: "10:30", barberIds: ["a", "b"] },
        ],
      },
    ];
    expect(nextFreeSlot(days)).toEqual({
      date: SUN,
      time: "10:00",
      barberId: "b",
    });
    expect(nextFreeSlot(days, "a")).toEqual({
      date: SUN,
      time: "10:30",
      barberId: "a",
    });
    expect(nextFreeSlot([{ date: SAT, status: "full", slots: [] }])).toBeNull();
  });

  it("offers the same time with another barber, then the next date", () => {
    const days: DayAvailability[] = [
      {
        date: SAT,
        status: "open",
        slots: [{ time: "14:00", barberIds: ["b"] }],
      },
      {
        date: SUN,
        status: "open",
        slots: [{ time: "10:00", barberIds: ["a"] }],
      },
    ];
    expect(findFallbacks(days, { date: SAT, time: "14:00" })).toEqual({
      sameTime: { time: "14:00", barberIds: ["b"] },
      nextDate: SUN,
    });
    expect(
      findFallbacks(days, { date: SAT, time: "15:00" }).sameTime,
    ).toBeNull();
    expect(
      findFallbacks(days, { date: SUN, time: "10:00" }).nextDate,
    ).toBeNull();
  });

  it("assigns 'any barber' to the one with fewer bookings that day", () => {
    const existing = [
      booking({ barberId: "a" }),
      booking({ id: "b2", barberId: "a", time: "11:00" }),
    ];
    expect(assignBarber(["a", "b"], existing, SAT)).toBe("b");
    expect(assignBarber(["a", "b"], [], SAT)).toBe("a");
  });

  it("reports open now with the closing time, or the next opening", () => {
    const open = openStatus(shop.hours, new Date("2026-12-26T15:00:00+08:00"));
    expect(open).toEqual({ isOpen: true, closesAt: "20:00" });
    const closed = openStatus(
      shop.hours,
      new Date("2026-12-26T21:00:00+08:00"),
    );
    expect(closed).toEqual({ isOpen: false, opensAt: "10:00", opensOn: SUN });
  });

  it("allows free cancellation up to the policy window before the start", () => {
    const b = booking({ date: SAT, time: "14:00" });
    expect(
      isFreeCancellation(b, new Date("2026-12-26T11:30:00+08:00"), 2),
    ).toBe(true);
    expect(
      isFreeCancellation(b, new Date("2026-12-26T12:30:00+08:00"), 2),
    ).toBe(false);
  });
});
