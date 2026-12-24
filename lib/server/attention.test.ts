// @vitest-environment node
import { beforeAll, beforeEach, expect, it } from "vitest";

import { attentionMethods } from "./attention";
import type { Db } from "./db/client";
import * as t from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";

const now = () => new Date("2027-01-05T15:00:00+08:00");
const row = {
  serviceId: "fade",
  barberId: "jun",
  durationMin: 40,
  price: 100,
  status: "confirmed" as const,
  customerName: "Test",
  phone: "09170000001",
};

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(() => resetTestDb(db));

it("lists absent barbers, then unmarked bookings, then failed texts", async () => {
  await db.insert(t.bookings).values([
    { ...row, id: "off-later", date: "2027-01-09", startMin: 600 },
    { ...row, id: "off-soon", date: "2027-01-08", startMin: 600 },
    { ...row, id: "fine", date: "2027-01-08", startMin: 600, barberId: "mark" },
    { ...row, id: "too-old", date: "2026-12-28", startMin: 600 },
    { ...row, id: "week-ago", date: "2026-12-29", startMin: 600 },
    // Ended at 14:44 and 14:45: only the first is more than 15 minutes ago.
    { ...row, id: "today", date: "2027-01-05", startMin: 844 },
    {
      ...row,
      id: "just-ended",
      date: "2027-01-05",
      startMin: 845,
      barberId: "mark",
    },
    {
      ...row,
      id: "marked",
      date: "2027-01-05",
      startMin: 600,
      status: "done",
    },
  ]);
  await db.insert(t.timeOff).values([
    { barberId: "jun", date: "2027-01-08" },
    { barberId: "jun", date: "2027-01-09" },
    { barberId: null, date: "2027-01-09" },
  ]);
  const text = {
    kind: "reminder" as const,
    phone: "09170000001",
    body: "Hi",
    status: "failed" as const,
    createdAt: now(),
  };
  await db.insert(t.messages).values([
    { ...text, dedupeKey: "a" },
    { ...text, dedupeKey: "b", status: "sent" },
    { ...text, dedupeKey: "c", createdAt: new Date("2026-12-28T10:00:00Z") },
  ]);

  const list = await attentionMethods({
    db,
    now,
    isOwner: true,
  }).getAttention();
  expect(
    list.map((a) => [
      a.kind,
      a.kind === "text-failed" ? a.message.id : a.booking.id,
    ]),
  ).toEqual([
    ["barber-off", "off-soon"],
    ["barber-off", "off-later"],
    ["unmarked", "today"],
    ["unmarked", "week-ago"],
    ["text-failed", 1],
  ]);
});

it("lists bookings that new opening hours left outside", async () => {
  await db.insert(t.bookings).values([
    { ...row, id: "fits", date: "2027-01-08", startMin: 1040 }, // ends at 18:00
    { ...row, id: "too-late", date: "2027-01-08", startMin: 1080 },
    { ...row, id: "closed-day", date: "2027-01-09", startMin: 600 },
  ]);
  const list = () =>
    attentionMethods({ db, now, isOwner: true }).getAttention();
  expect(await list()).toEqual([]);
  await db.update(t.settings).set({
    hours: [0, 1, 2, 3, 4, 5, 6].map((day) =>
      day === 6
        ? { day, closed: true }
        : { day, open: "09:00", close: "18:00" },
    ),
  });
  expect(
    (await list()).map((a) => [
      a.kind,
      a.kind !== "text-failed" && a.booking.id,
    ]),
  ).toEqual([
    ["shop-closed", "too-late"],
    ["shop-closed", "closed-day"],
  ]);
});
