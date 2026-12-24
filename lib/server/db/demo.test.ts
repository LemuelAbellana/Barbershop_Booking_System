import { describe, expect, it } from "vitest";
import { addDays, weekdayOf } from "@/lib/format";
import { getAvailability } from "@/lib/booking/slots";
import { shop } from "@/config/shop";
import { seedFor } from "./demo";

const TODAY = "2026-12-20"; // a Sunday
const availability = (serviceId: string, days: number) => {
  const { services, barbers, bookings } = seedFor(TODAY);
  return getAvailability({
    service: services.find((s) => s.id === serviceId)!,
    barbers,
    hours: shop.hours,
    bookings,
    timeOff: [],
    barberId: "any",
    from: TODAY,
    days,
    now: new Date(`${TODAY}T10:00:00+08:00`),
  });
};

describe("seed data", () => {
  it("is the same every time for the same day", () => {
    const first = JSON.stringify(seedFor("2026-12-20"));
    seedFor("2026-12-21");
    expect(JSON.stringify(seedFor("2026-12-20"))).toBe(first);
  });

  it("keeps a date's bookings the same when today moves", () => {
    const key = (b: {
      id: string;
      time: string;
      serviceId: string;
      clientId?: string;
    }) => `${b.id}|${b.time}|${b.serviceId}|${b.clientId}`;
    const from = (today: string) =>
      seedFor(today)
        .bookings.filter(
          (b) => b.date > addDays(TODAY, 1) && b.date <= addDays(TODAY, 13),
        )
        .map(key);
    expect(from(addDays(TODAY, 1))).toEqual(from(TODAY));
  });

  it("has 30 reviews of 4 or 5 stars, including the three given", () => {
    const { reviews } = seedFor(TODAY);
    expect(reviews).toHaveLength(30);
    expect(reviews.every((r) => r.rating >= 4 && r.rating <= 5)).toBe(true);
    const names = reviews.map((r) => r.author);
    expect(names).toEqual(
      expect.arrayContaining(["Carlo D.", "Anne M.", "Jomar P."]),
    );
    expect(reviews.every((r) => /^[A-Z][\w-]+ [A-Z]\.$/.test(r.author))).toBe(
      true,
    );
  });

  it("has 20 clients, one blocked and one with a note, and 3 walk-ins", () => {
    const { clients, queue } = seedFor(TODAY);
    expect(clients).toHaveLength(20);
    expect(clients.filter((c) => c.isBlocked)).toHaveLength(1);
    expect(
      clients.find((c) => c.note === "Prefers scissors on top"),
    ).toBeDefined();
    expect(queue).toHaveLength(3);
  });

  it("fills about 60-70% of the open days and fully books next Saturday", () => {
    const { bookings } = seedFor(TODAY);
    const saturday = addDays(TODAY, 6);
    expect(weekdayOf(saturday)).toBe(6);
    const days = availability("beard-trim", 14);
    expect(days.find((d) => d.date === saturday)?.status).toBe("full");
    const others = days.filter(
      (d) => d.date !== saturday && d.status !== "closed",
    );
    expect(others.some((d) => d.slots.length > 0)).toBe(true);

    const cells = bookings
      .filter(
        (b) =>
          b.date > TODAY && b.date !== saturday && b.status !== "cancelled",
      )
      .reduce((n, b) => n + Math.ceil(b.durationMin / 30), 0);
    const capacity = days
      .filter((d) => d.date > TODAY && d.date !== saturday)
      .reduce((n, d) => {
        const barbers = seedFor(TODAY).barbers.filter(
          (b) => !b.daysOff.includes(weekdayOf(d.date)),
        ).length;
        const hours = weekdayOf(d.date) === 0 ? 8 : 11;
        return n + barbers * (hours * 2 - 2);
      }, 0);
    expect(cells / capacity).toBeGreaterThan(0.55);
    expect(cells / capacity).toBeLessThan(0.75);
  });

  it("lets only Rico do Hair Design", () => {
    const days = availability("hair-design", 7);
    const ids = new Set(
      days.flatMap((d) => d.slots.flatMap((s) => s.barberIds)),
    );
    expect([...ids]).toEqual(["rico"]);
  });
});
