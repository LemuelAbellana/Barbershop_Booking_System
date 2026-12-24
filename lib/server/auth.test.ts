// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSession, isLoginSetUp, isPassword, isSession } from "./auth";

const NOW = new Date("2026-12-24T10:00:00+08:00");
const later = (days: number) => new Date(NOW.getTime() + days * 86_400_000);

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", "clean-fade-daily");
  vi.stubEnv("SESSION_SECRET", "secret");
});
afterEach(() => vi.unstubAllEnvs());

describe("session", () => {
  it("lasts 30 days", () => {
    const { value } = createSession(NOW);
    expect(isSession(value, later(29.9))).toBe(true);
    expect(isSession(value, later(30))).toBe(false);
  });

  it("refuses a changed, cut or missing cookie", () => {
    const { value } = createSession(NOW);
    const [expiresAt, signature] = value.split(".");
    expect(isSession(value, NOW)).toBe(true);
    expect(isSession(`${Number(expiresAt) + 1}.${signature}`, NOW)).toBe(false);
    expect(isSession(`${expiresAt}.${signature?.slice(1)}`, NOW)).toBe(false);
    expect(isSession(`${value}.x`, NOW)).toBe(false);
    expect(isSession(expiresAt, NOW)).toBe(false);
    expect(isSession(undefined, NOW)).toBe(false);
  });

  it.each(["ADMIN_PASSWORD", "SESSION_SECRET"])(
    "ends when %s changes",
    (name) => {
      const { value } = createSession(NOW);
      vi.stubEnv(name, "new");
      expect(isSession(value, NOW)).toBe(false);
    },
  );

  it("can't be read by scripts, and needs https on the live site", () => {
    expect(createSession(NOW)).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 30 * 86_400,
    });
    vi.stubEnv("NODE_ENV", "production");
    expect(createSession(NOW).secure).toBe(true);
  });
});

it("accepts only the right password", () => {
  expect(isPassword("clean-fade-daily")).toBe(true);
  expect(isPassword("clean-fade-daily ")).toBe(false);
  expect(isPassword("")).toBe(false);
});

it.each(["ADMIN_PASSWORD", "SESSION_SECRET"])(
  "lets nobody in without %s",
  (name) => {
    const { value } = createSession(NOW);
    expect(isLoginSetUp()).toBe(true);
    vi.stubEnv(name, "");
    expect(isLoginSetUp()).toBe(false);
    expect(isPassword("")).toBe(false);
    expect(isPassword("clean-fade-daily")).toBe(false);
    expect(isSession(value, NOW)).toBe(false);
  },
);

it("counts a short password as not set", () => {
  vi.stubEnv("ADMIN_PASSWORD", "short-one11");
  expect(isPassword("short-one11")).toBe(false);
  vi.stubEnv("ADMIN_PASSWORD", "long-enough1");
  expect(isPassword("long-enough1")).toBe(true);
});
