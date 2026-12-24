// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createSession } from "@/lib/server/auth";
import { proxy } from "@/proxy";

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", "clean-fade-daily");
  vi.stubEnv("SESSION_SECRET", "secret");
});
afterEach(() => vi.unstubAllEnvs());

function goTo(path: string, isSignedIn: boolean) {
  const { name, value } = createSession(new Date());
  const cookie = `${name}=${isSignedIn ? value : "9999999999999.fake"}`;
  return proxy(
    new NextRequest(`https://shop.test${path}`, { headers: { cookie } }),
  ).headers.get("location");
}

it("sends visitors to the login, and the owner past it", () => {
  expect(goTo("/admin/clients", false)).toBe("https://shop.test/login");
  expect(goTo("/admin/clients", true)).toBeNull();
  expect(goTo("/login", true)).toBe("https://shop.test/admin");
  expect(goTo("/login", false)).toBeNull();
});
