// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { Db } from "./db/client";
import { bookings, clients, messages, timeOff } from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";
import { queueMethods } from "./queue";

const DAY = "2026-12-24"; // a Thursday: all four barbers work, 09:00 to 20:00
let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(() => resetTestDb(db));

const at = (time: string, isOwner = false, date = DAY) =>
  queueMethods({
    get db() {
      return db;
    },
    now: () => new Date(`${date}T${time}:00+08:00`),
    isOwner,
  });
const visitor = at("10:00");
const owner = at("10:00", true);
const walkIn = (name: string, phone = "", serviceId = "fade") =>
  visitor.joinQueue({ name, serviceId, phone });
const sentTo = async () =>
  (await db.select().from(messages)).map((m) => [m.kind, m.phone]);

describe("what each person sees", () => {
  it("hides other people's ids, surnames and phones from visitors", async () => {
    await walkIn("Tony Reyes", "0917 000 0001");
    const mine = await walkIn("Ana Cruz", "0917 000 0002");
    expect(mine).not.toHaveProperty("phone");
    const { entries } = await visitor.getQueue(mine.id);
    expect(entries.map((e) => [e.id, e.name])).toEqual([
      ["1", "Tony"],
      [mine.id, "Ana Cruz"],
    ]);
    expect(JSON.stringify(entries)).not.toContain("0917");
  });

  it("shows the owner real ids, full names and phones", async () => {
    const tony = await walkIn("Tony Reyes", "0917 000 0001");
    expect((await owner.getQueue()).entries).toEqual([
      { ...tony, phone: "09170000001" },
    ]);
  });

  it("starts empty the next day", async () => {
    await walkIn("Tony Reyes");
    expect((await visitor.getQueue()).entries).toHaveLength(1);
    expect(
      (await at("10:00", false, "2026-12-26").getQueue()).entries,
    ).toHaveLength(0);
  });
});

describe("waits", () => {
  it("counts the booked chairs, not only the line", async () => {
    await db.insert(bookings).values(
      ["jun", "mark", "rico", "paolo"].map((barberId, i) => ({
        id: barberId,
        barberId,
        serviceId: "fade",
        date: DAY,
        startMin: 580,
        durationMin: 50 + i * 10, // free at 10:30, 10:40, 10:50 and 11:00
        price: 100,
        status: "arrived" as const,
        customerName: "Booked Guest",
        phone: "09179999999",
      })),
    );
    expect((await visitor.getQueue()).newcomerWaitMin).toBe(30);
    expect((await walkIn("Tony Reyes")).estimatedWaitMin).toBe(30);
    expect((await walkIn("Ana Cruz")).estimatedWaitMin).toBe(40);
  });

  it("gives everyone the first free barber, in order", async () => {
    await walkIn("Tony Reyes"); // 40 minutes
    const second = await walkIn("Ana Cruz"); // 40 minutes
    expect(second.estimatedWaitMin).toBe(0);
    expect(await visitor.getQueue()).toMatchObject({
      entries: [{ estimatedWaitMin: 0 }, { estimatedWaitMin: 0 }],
      newcomerWaitMin: 0,
    });
    await db
      .insert(timeOff)
      .values(
        ["jun", "mark", "rico"].map((barberId) => ({ barberId, date: DAY })),
      );
    expect(await visitor.getQueue()).toMatchObject({
      entries: [{ estimatedWaitMin: 0 }, { estimatedWaitMin: 40 }],
      newcomerWaitMin: 80,
    });
  });
});

describe("joining", () => {
  const tony = { name: "Tony Reyes", serviceId: "fade" };

  it("refuses before opening, after closing and on a day off", async () => {
    await expect(at("08:59").joinQueue(tony)).rejects.toMatchObject({
      code: "invalid",
    });
    await expect(at("20:00").joinQueue(tony)).rejects.toMatchObject({
      code: "invalid",
    });
    await at("09:00").joinQueue(tony);
    await db.insert(timeOff).values({ barberId: null, date: DAY });
    await expect(visitor.joinQueue(tony)).rejects.toMatchObject({
      code: "invalid",
    });
  });

  it("refuses a service nobody at work today does", async () => {
    // Only Rico does designs.
    await db.insert(timeOff).values({ barberId: "rico", date: DAY });
    await expect(walkIn("Tony", "", "hair-design")).rejects.toThrow(
      /Nobody who does this/,
    );
  });

  it("refuses an unknown service and a bad number", async () => {
    await expect(walkIn("Tony", "", "nope")).rejects.toMatchObject({
      code: "not-found",
    });
    await expect(walkIn("Tony", "123")).rejects.toMatchObject({
      code: "invalid",
    });
  });

  it("takes a number once per line, however it is typed", async () => {
    const tony = await walkIn("Tony", "0917 000 0001");
    await expect(walkIn("Tony", "+63 917 000 0001")).rejects.toMatchObject({
      code: "invalid",
      message: "This number is already in the queue.",
    });
    await walkIn("Ana", "0917 000 0002");
    await walkIn("Ben");
    await walkIn("Carl");
    await visitor.removeFromQueue(tony.id);
    await walkIn("Tony", "0917 000 0001");
    expect((await visitor.getQueue()).entries).toHaveLength(4);
  });

  it("takes 30 people, not 31", async () => {
    for (let n = 0; n < 30; n++) await walkIn(`Guest ${n}`);
    await expect(walkIn("Guest 31")).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("the text to whoever is next", () => {
  it("goes out once when the person ahead leaves, not on joining an empty line", async () => {
    const tony = await walkIn("Tony", "0917 000 0001");
    const ana = await walkIn("Ana", "0917 000 0002");
    const ben = await walkIn("Ben", "0917 000 0003");
    expect(await sentTo()).toEqual([]);
    await visitor.removeFromQueue(ben.id);
    await visitor.removeFromQueue("unknown");
    expect(await sentTo()).toEqual([]);
    await visitor.removeFromQueue(tony.id);
    await visitor.removeFromQueue(tony.id);
    expect(await sentTo()).toEqual([["queue-next", "09170000002"]]);
    expect((await owner.getQueue()).entries.map((e) => e.id)).toEqual([ana.id]);
  });

  it("skips someone without a number", async () => {
    const tony = await walkIn("Tony");
    await walkIn("Ana");
    await visitor.removeFromQueue(tony.id);
    expect(await sentTo()).toEqual([]);
  });
});

describe("serving", () => {
  const busy = (id: string, barberId: string, startMin: number) => ({
    id,
    barberId,
    startMin,
    serviceId: "fade",
    date: DAY,
    durationMin: 40,
    price: 100,
    status: "confirmed" as const,
    customerName: "Booked Guest",
    phone: "09179999999",
  });

  it("puts the walk-in in a free chair now, linked to their client record", async () => {
    await db
      .insert(clients)
      .values({ id: "c-tony", name: "Tony", phone: "09170000001" });
    await db.insert(bookings).values(busy("b1", "jun", 630));
    const tony = await walkIn("Tony Reyes", "0917 000 0001");
    await walkIn("Ana Cruz", "0917 000 0002");
    expect(await owner.serveWalkIn(tony.id)).toMatchObject({
      barberId: "mark",
      clientId: "c-tony",
      customerName: "Tony Reyes",
      phone: "09170000001",
      status: "arrived",
      time: "10:00",
      durationMin: 40,
      price: 100,
    });
    expect((await owner.getQueue()).entries.map((e) => e.name)).toEqual([
      "Ana Cruz",
    ]);
    expect(await sentTo()).toEqual([["queue-next", "09170000002"]]);
    await expect(owner.serveWalkIn(tony.id)).rejects.toMatchObject({
      code: "not-found",
    });
  });

  it("keeps a walk-in without a number out of the client list", async () => {
    const tony = await walkIn("Tony Reyes");
    const booking = await owner.serveWalkIn(tony.id);
    expect(booking.phone).toBe("");
    expect(booking).not.toHaveProperty("clientId");
  });

  it("says when nobody is free, counting bookings, time off and lunch", async () => {
    // 12:20 for 40 minutes: Jun (12:00) and Mark (12:30) are at lunch.
    const noon = at("12:20", true);
    const tony = await walkIn("Tony Reyes");
    await db.insert(bookings).values(busy("b1", "rico", 750));
    await db.insert(timeOff).values({ barberId: "paolo", date: DAY });
    await expect(noon.serveWalkIn(tony.id)).rejects.toMatchObject({
      code: "invalid",
      message: "No barber is free for 40 minutes yet.",
    });
    expect((await noon.getQueue()).entries).toHaveLength(1);
    await db.delete(timeOff);
    expect((await noon.serveWalkIn(tony.id)).barberId).toBe("paolo");
  });

  it("says why when nobody in today does it any more", async () => {
    const tony = await walkIn("Tony Reyes", "", "hair-design");
    await db.insert(timeOff).values({ barberId: "rico", date: DAY });
    await expect(owner.serveWalkIn(tony.id)).rejects.toThrow(
      /Nobody who does .* is in today\. Remove Tony Reyes/,
    );
  });

  it("only picks a barber who does that service", async () => {
    const tony = await walkIn("Tony Reyes", "", "hair-design");
    expect((await owner.serveWalkIn(tony.id)).barberId).toBe("rico");
  });
});
