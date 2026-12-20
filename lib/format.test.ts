import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDate,
  formatDuration,
  formatPrice,
  formatRating,
  formatSlotLabel,
  formatTime,
  toShopDate,
  toShopTime,
  weekdayOf,
} from "@/lib/format";

describe("format", () => {
  it("formats PHP prices with the peso sign and no empty cents", () => {
    expect(formatPrice(100)).toBe("₱100");
    expect(formatPrice(1250)).toBe("₱1,250");
  });

  it("formats ratings with one decimal", () => {
    expect(formatRating(4.8)).toBe("4.8");
    expect(formatRating(5)).toBe("5.0");
    expect(formatRating(4.86)).toBe("4.9");
  });

  it("formats 12-hour time labels", () => {
    expect(formatTime("00:00")).toBe("12:00 AM");
    expect(formatTime("09:05")).toBe("9:05 AM");
    expect(formatTime("12:00")).toBe("12:00 PM");
    expect(formatTime("14:30")).toBe("2:30 PM");
    expect(formatTime("20:00")).toBe("8:00 PM");
  });

  it("formats durations", () => {
    expect(formatDuration(30)).toBe("30 min");
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(70)).toBe("1 hr 10 min");
  });

  it("reads the date and time in Manila, not UTC", () => {
    // 17:30 UTC on Dec 20 is 01:30 on Dec 21 in Manila.
    const now = new Date("2026-12-20T17:30:00Z");
    expect(toShopDate(now)).toBe("2026-12-21");
    expect(toShopTime(now)).toBe("01:30");
  });

  it("does date maths on shop days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekdayOf("2026-12-26")).toBe(6);
    expect(formatDate("2026-12-26")).toBe("Sat, Dec 26");
  });

  it("labels slots relative to today", () => {
    const now = new Date("2026-12-20T02:00:00Z"); // 10:00 on Dec 20 in Manila
    expect(formatSlotLabel("2026-12-20", "15:00", now)).toBe("Today 3:00 PM");
    expect(formatSlotLabel("2026-12-21", "10:00", now)).toBe(
      "Tomorrow 10:00 AM",
    );
    expect(formatSlotLabel("2026-12-26", "14:30", now)).toBe(
      "Sat, Dec 26 2:30 PM",
    );
  });
});
