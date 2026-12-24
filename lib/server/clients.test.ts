// @vitest-environment node
import { beforeAll, beforeEach, expect, it } from "vitest";

import { clientMethods } from "./clients";
import type { Db } from "./db/client";
import { bookings, clients } from "./db/schema";
import { createTestDb, resetTestDb } from "./db/testing";

let db: Db;
let methods: ReturnType<typeof clientMethods>;
beforeAll(async () => {
  db = await createTestDb();
  methods = clientMethods({
    db,
    now: () => new Date("2026-12-24T10:00:00+08:00"),
    isOwner: true,
  });
});
beforeEach(async () => {
  await resetTestDb(db);
  await db.insert(clients).values([
    { id: "c-tony", name: "Tony Reyes", phone: "09170000001" },
    {
      id: "c-ana",
      name: "ana Cruz",
      phone: "09170000002",
      blockedBy: "no-shows",
    },
  ]);
  const booking = {
    serviceId: "fade",
    barberId: "jun",
    clientId: "c-tony",
    startMin: 600,
    durationMin: 40,
    price: 100,
    customerName: "Tony Reyes",
    phone: "09170000001",
  };
  await db.insert(bookings).values([
    { ...booking, id: "1", date: "2026-12-01", status: "done" },
    { ...booking, id: "2", date: "2026-12-10", status: "done" },
    { ...booking, id: "3", date: "2026-12-15", status: "no-show" },
    { ...booking, id: "4", date: "2026-12-28", status: "confirmed" },
  ]);
});

it("lists clients by name and counts only finished visits", async () => {
  expect(await methods.listClients()).toEqual([
    {
      id: "c-ana",
      name: "ana Cruz",
      phone: "09170000002",
      isBlocked: true,
      blockedBy: "no-shows",
      visits: 0,
    },
    {
      id: "c-tony",
      name: "Tony Reyes",
      phone: "09170000001",
      isBlocked: false,
      visits: 2,
      lastVisit: "2026-12-10",
    },
  ]);
});

it("blocks as the owner and unblocks", async () => {
  expect(await methods.setClientBlocked("c-tony", true)).toMatchObject({
    isBlocked: true,
    blockedBy: "owner",
    visits: 2,
  });
  const unblocked = await methods.setClientBlocked("c-tony", false);
  expect(unblocked.isBlocked).toBe(false);
  expect(unblocked.blockedBy).toBeUndefined();
  await expect(methods.setClientBlocked("nope", true)).rejects.toMatchObject({
    code: "not-found",
  });
});

it("saves and clears a note, up to 300 characters", async () => {
  const note = "A".repeat(300);
  expect((await methods.setClientNote("c-tony", note)).note).toBe(note);
  await expect(
    methods.setClientNote("c-tony", `${note}A`),
  ).rejects.toMatchObject({ code: "invalid" });
  expect((await methods.setClientNote("c-tony", " ")).note).toBeUndefined();
});
