import { describe, expect, it } from "vitest";

import { shopInstant } from "@/lib/format";
import { closedNote, hourCount } from "./booking-status";

const now = shopInstant("2027-01-08", "12:00");
const at = (time: string) => ({ date: "2027-01-08", time });

describe("closedNote", () => {
  it("leaves an upcoming booking open to changes", () => {
    expect(closedNote({ status: "confirmed", ...at("12:30") }, now)).toBeNull();
  });

  it("closes a confirmed booking once its time has started", () => {
    expect(
      closedNote({ status: "confirmed", ...at("12:00") }, now)?.title,
    ).toBe("This time has passed");
  });

  it("closes every other status, even before the time", () => {
    for (const status of ["arrived", "done", "no-show", "cancelled"] as const)
      expect(closedNote({ status, ...at("15:00") }, now)).not.toBeNull();
  });
});

it("counts hours in words", () => {
  expect([hourCount(1), hourCount(2)]).toEqual(["1 hour", "2 hours"]);
});
