// @vitest-environment node
import { beforeAll, expect, it } from "vitest";

import type { Db } from "./db/client";
import { createTestDb } from "./db/testing";
import { clientIp, hit } from "./rateLimit";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

it("refuses past the limit, per key, until the window ends", async () => {
  const start = new Date("2026-12-24T10:00:00+08:00").getTime();
  const tryAt = (ms: number, key = "a") =>
    hit(db, new Date(start + ms), key, 2, 60_000);
  await tryAt(0);
  await tryAt(1000);
  await expect(tryAt(59_999)).rejects.toMatchObject({ code: "too-many" });
  await tryAt(59_999, "b");
  await tryAt(60_000);
  await tryAt(60_001);
  await expect(tryAt(60_002)).rejects.toMatchObject({ code: "too-many" });
});

it("reads the address our own proxy wrote, not one the visitor made up", () => {
  const ip = (value?: string) =>
    clientIp(new Headers(value ? { "x-forwarded-for": value } : {}));
  expect(ip("1.1.1.1")).toBe("1.1.1.1");
  expect(ip("9.9.9.9, 1.1.1.1")).toBe("1.1.1.1");
  expect(ip()).toBe("unknown");
});
