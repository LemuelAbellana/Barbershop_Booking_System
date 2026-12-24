// @vitest-environment node
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { runAutomations } from "./automations";
import { bookingMethods } from "./bookings";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";
import { flushMessages } from "./sms";

vi.mock("./sms", () => ({ flushMessages: vi.fn(async () => {}) }));

const TODAY = "2027-01-07";
const TOMORROW = "2027-01-08";
const at = (time: string) => () => new Date(`${TODAY}T${time}:00+08:00`);
const row = {
  serviceId: "fade",
  barberId: "jun",
  date: TOMORROW,
  startMin: 600,
  durationMin: 40,
  price: 100,
  status: "confirmed" as const,
  customerName: "Test",
  phone: "09170000001",
  createdAt: new Date("2027-01-06T10:00:00+08:00"),
};

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(() => resetTestDb(db));
afterEach(() => vi.restoreAllMocks());

const tick = (time: string) =>
  runAutomations({ db, now: at(time), isOwner: false });
const reminded = async () =>
  (await db.select().from(t.messages)).map((m) => m.dedupeKey.split(":")[1]);

describe("reminders", () => {
  it("texts tomorrow's clients once, only during the day", async () => {
    await db.insert(t.bookings).values([
      { ...row, id: "yes" },
      { ...row, id: "off", barberId: "mark" },
      { ...row, id: "cancelled", barberId: "rico", status: "cancelled" },
      { ...row, id: "today", date: TODAY, startMin: 1100 },
      {
        ...row,
        id: "new",
        barberId: "paolo",
        createdAt: at("08:00")(),
      },
    ]);
    await db.insert(t.timeOff).values({ barberId: "mark", date: TOMORROW });
    await tick("09:59");
    await tick("20:00");
    expect(await reminded()).toEqual([]);
    await tick("10:00");
    await tick("10:01");
    expect(await reminded()).toEqual(["yes"]);
  });
});

describe("housekeeping", () => {
  it("marks an arrived client done when their time ends", async () => {
    await db.insert(t.bookings).values([
      { ...row, id: "over", date: TODAY, status: "arrived" },
      { ...row, id: "busy", date: TODAY, status: "arrived", startMin: 641 },
      {
        ...row,
        id: "unmarked",
        date: TODAY,
        startMin: 540,
      },
    ]);
    await tick("10:40");
    const rows = await db.select().from(t.bookings);
    expect(Object.fromEntries(rows.map((b) => [b.id, b.status]))).toEqual({
      over: "done",
      busy: "arrived",
      unmarked: "confirmed",
    });
  });

  it("counts a late client's time from when they arrived", async () => {
    await db
      .insert(t.bookings)
      .values({ ...row, id: "late", date: TODAY, startMin: 600 });
    await bookingMethods({
      db,
      now: at("10:30"),
      isOwner: true,
    }).updateBookingStatus("late", "arrived");
    const status = async () => (await db.select().from(t.bookings))[0]?.status;
    await tick("11:09");
    expect(await status()).toBe("arrived");
    await tick("11:10");
    expect(await status()).toBe("done");
  });

  it("removes what is out of date and keeps the rest", async () => {
    const yesterday = "2027-01-06";
    for (const date of [yesterday, TODAY]) {
      await db
        .insert(t.queueEntries)
        .values({ id: date, name: "Test", serviceId: "fade", date });
      await db.insert(t.waitlist).values({
        serviceId: "fade",
        barberId: "any",
        date,
        fullName: "Test",
        phone: "09170000001",
      });
    }
    await db.insert(t.rateLimits).values([
      { key: "old", count: 1, resetAt: at("09:00")() },
      { key: "new", count: 1, resetAt: at("11:00")() },
    ]);
    const text = { kind: "moved" as const, phone: "09170000001", body: "Hi" };
    await db.insert(t.messages).values([
      {
        ...text,
        dedupeKey: "old",
        createdAt: new Date("2026-10-08T00:00:00Z"),
      },
      {
        ...text,
        dedupeKey: "new",
        createdAt: new Date("2026-10-10T00:00:00Z"),
      },
    ]);
    await tick("10:00");
    expect(await db.select().from(t.queueEntries)).toMatchObject([
      { id: TODAY },
    ]);
    expect(await db.select().from(t.waitlist)).toMatchObject([{ date: TODAY }]);
    expect(await db.select().from(t.rateLimits)).toMatchObject([
      { key: "new" },
    ]);
    expect(await db.select().from(t.messages)).toMatchObject([
      { dedupeKey: "new" },
    ]);
  });

  it("carries on after a failing step and logs no personal data", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await db
      .insert(t.bookings)
      .values({ ...row, id: "over", date: TODAY, status: "arrived" });
    vi.spyOn(db, "transaction").mockRejectedValueOnce(
      new Error("Failed query, params: 09170000001", {
        cause: Object.assign(new Error("09170000001"), { code: "57014" }),
      }),
    );
    vi.mocked(flushMessages).mockClear();
    await tick("12:00");
    expect(log.mock.calls).toEqual([
      [expect.stringMatching(/^Automation remindTomorrow: Error code 57014/)],
    ]);
    expect((await db.select().from(t.bookings))[0]?.status).toBe("done");
    expect(flushMessages).toHaveBeenCalledOnce();
  });
});
