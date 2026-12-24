import { describe, expect, it } from "vitest";

import { shopInstant } from "@/lib/format";
import type { DayHours } from "@/lib/types";
import { openText } from "./OpenNowBadge";

// 2027-01-08 is a Friday.
const hours: DayHours[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  day,
  open: "09:00",
  close: "20:00",
}));
const noon = shopInstant("2027-01-08", "12:00");

describe("openText", () => {
  it("follows the owner's hours", () => {
    expect(openText({ hours, closedDates: [] }, noon)).toBe(
      "Open now · closes 8:00 PM",
    );
  });

  it("does not claim to be open on a day off", () => {
    expect(openText({ hours, closedDates: ["2027-01-08"] }, noon)).toBe(
      "Closed · opens tomorrow 9:00 AM",
    );
  });

  it("skips days off when saying when it opens next", () => {
    const closedDates = ["2027-01-08", "2027-01-09"];
    expect(openText({ hours, closedDates }, noon)).toBe(
      "Closed · opens Sun 9:00 AM",
    );
    const evening = shopInstant("2027-01-07", "21:00");
    expect(openText({ hours, closedDates }, evening)).toBe(
      "Closed · opens Sun 9:00 AM",
    );
  });

  it("says closed when no weekday has hours", () => {
    const shut = hours.map(({ day }) => ({ day, closed: true as const }));
    expect(openText({ hours: shut, closedDates: [] }, noon)).toBe("Closed");
  });
});
