import { describe, expect, it } from "vitest";

import type { QueueEntry, Service } from "@/lib/types";
import { newcomerWait, waitText } from "./queueWait";

const service = (id: string, durationMin: number): Service => ({
  id,
  name: id,
  category: "Haircuts",
  description: "x",
  price: 100,
  durationMin,
  isPopular: false,
  depositRequired: false,
});
const entry = (serviceId: string): QueueEntry => ({
  id: serviceId,
  name: "A",
  serviceId,
  barberId: "any",
  estimatedWaitMin: 0,
});

describe("newcomerWait", () => {
  const services = [service("cut", 30), service("beard", 20)];

  it("is zero for an empty queue", () => {
    expect(newcomerWait([], services)).toBe(0);
  });

  it("halves the time ahead and rounds to 5 minutes", () => {
    expect(newcomerWait([entry("cut"), entry("beard")], services)).toBe(25);
  });

  it("counts an unknown service as 30 minutes", () => {
    expect(newcomerWait([entry("gone")], services)).toBe(15);
  });
});

describe("waitText", () => {
  it("says how many are ahead and how long", () => {
    expect(waitText(3, 25)).toBe("3 ahead · about 25 min");
  });

  it("says there is no wait for an empty queue", () => {
    expect(waitText(0, 0)).toBe("No wait");
  });
});
