// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { register } from "./instrumentation";

const runAutomations = vi.hoisted(() => vi.fn());
vi.mock("@/lib/server/automations", () => ({ runAutomations }));
vi.mock("@/lib/server/data", () => ({ serverCtx: () => ({}) }));

beforeEach(() => {
  vi.useFakeTimers();
  runAutomations.mockReset();
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("DATABASE_URL", "postgres://test");
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("ticks once a minute after a reload, survives a crash, and never overlaps", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await register();
  await register();
  runAutomations.mockRejectedValueOnce(new Error("database down"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(runAutomations).toHaveBeenCalledTimes(1);

  let finish = () => {};
  runAutomations.mockReturnValueOnce(
    new Promise<void>((resolve) => (finish = resolve)),
  );
  await vi.advanceTimersByTimeAsync(180_000);
  expect(runAutomations).toHaveBeenCalledTimes(2);
  finish();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(runAutomations).toHaveBeenCalledTimes(3);
});

it.each([
  ["without a database", "DATABASE_URL", ""],
  ["during the build", "NEXT_PHASE", "phase-production-build"],
  ["outside Node.js", "NEXT_RUNTIME", "edge"],
])("does nothing %s", async (_when, name, value) => {
  vi.stubEnv(name, value);
  await register();
  await vi.advanceTimersByTimeAsync(120_000);
  expect(runAutomations).not.toHaveBeenCalled();
});
