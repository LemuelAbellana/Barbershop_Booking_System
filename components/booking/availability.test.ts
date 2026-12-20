import { describe, expect, it } from "vitest";

import type { DayAvailability } from "@/lib/types";
import { dayToShow } from "./availability";

const slots = [{ time: "09:00", barberIds: ["jun"] }];
const days: DayAvailability[] = [
  { date: "2026-12-20", status: "full", slots: [] },
  { date: "2026-12-21", status: "open", slots },
  { date: "2026-12-22", status: "open", slots },
];

describe("dayToShow", () => {
  it("shows the requested day when it is loaded", () => {
    expect(dayToShow(days, "2026-12-22")?.date).toBe("2026-12-22");
  });

  it("falls back to the first open day when the date is outside the loaded days", () => {
    expect(dayToShow(days, "2026-03-01")?.date).toBe("2026-12-21");
    expect(dayToShow(days, "2027-06-01")?.date).toBe("2026-12-21");
  });

  it("uses the first open day with no date, and the first day when none is open", () => {
    expect(dayToShow(days)?.date).toBe("2026-12-21");
    expect(dayToShow(days.slice(0, 1))?.date).toBe("2026-12-20");
    expect(dayToShow([])).toBeUndefined();
  });
});
