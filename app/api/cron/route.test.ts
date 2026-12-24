// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { GET } from "./route";

const runAutomations = vi.hoisted(() => vi.fn());
vi.mock("@/lib/server/automations", () => ({ runAutomations }));
vi.mock("@/lib/server/data", () => ({ serverCtx: () => ({}) }));

beforeEach(() => runAutomations.mockReset());
afterEach(() => vi.unstubAllEnvs());

const call = async (authorization?: string) =>
  (
    await GET(
      new Request("https://shop.test/api/cron", {
        headers: authorization ? { authorization } : {},
      }),
    )
  ).status;

it("runs the automations only with the right secret", async () => {
  vi.stubEnv("CRON_SECRET", "tick");
  expect(await call()).toBe(401);
  expect(await call("Bearer tock")).toBe(401);
  expect(runAutomations).not.toHaveBeenCalled();
  expect(await call("Bearer tick")).toBe(200);
  expect(runAutomations).toHaveBeenCalledTimes(1);
});

it("refuses everyone when no secret is set", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect(await call("Bearer ")).toBe(401);
  expect(await call("Bearer undefined")).toBe(401);
  expect(runAutomations).not.toHaveBeenCalled();
});
