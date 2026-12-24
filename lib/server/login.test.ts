// @vitest-environment node
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { isSession } from "@/lib/server/auth";
import type { Db } from "@/lib/server/db/client";
import { createTestDb, resetTestDb } from "@/lib/server/db/testing";
import { signIn, signOut } from "@/app/login/actions";

const test = vi.hoisted(() => ({
  db: undefined as unknown,
  cookies: { set: vi.fn(), delete: vi.fn() },
}));
vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve(test.cookies),
  headers: () => Promise.resolve(new Headers({ "x-forwarded-for": "1.1.1.1" })),
}));
// The real one also stops the action by throwing.
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("@/lib/server/data", () => ({
  serverCtx: () => ({ db: test.db, now: () => new Date(), isOwner: false }),
}));

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
  test.db = db;
});
beforeEach(async () => {
  await resetTestDb(db);
  vi.clearAllMocks();
  vi.stubEnv("ADMIN_PASSWORD", "clean-fade-daily");
  vi.stubEnv("SESSION_SECRET", "secret");
});
afterEach(() => vi.unstubAllEnvs());

const tryPassword = (password: string) => {
  const form = new FormData();
  form.set("password", password);
  return signIn({}, form);
};

it("signs in with the right password only", async () => {
  expect(await tryPassword("nope")).toEqual({
    error: "That password isn't right.",
  });
  expect(test.cookies.set).not.toHaveBeenCalled();
  await expect(tryPassword("clean-fade-daily")).rejects.toThrow(
    "redirect /admin",
  );
  const [cookie] = test.cookies.set.mock.calls[0] ?? [];
  expect(isSession(cookie.value, new Date())).toBe(true);
});

it("stops after 10 tries, even with the right password", async () => {
  for (let n = 0; n < 10; n++) await tryPassword("nope");
  expect((await tryPassword("clean-fade-daily")).error).toMatch(
    /Too many tries/,
  );
  expect(test.cookies.set).not.toHaveBeenCalled();
});

it("says so when no password is set up", async () => {
  vi.stubEnv("ADMIN_PASSWORD", "");
  expect((await tryPassword("")).error).toMatch(/isn't set up/);
});

it("signs out", async () => {
  await expect(signOut()).rejects.toThrow("redirect /login");
  expect(test.cookies.delete).toHaveBeenCalledWith("owner-session");
});
