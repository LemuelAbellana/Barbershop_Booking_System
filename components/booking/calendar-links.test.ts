import { describe, expect, it } from "vitest";

import { calendarEvent, googleCalendarUrl, icsFile } from "./calendar-links";

const event = calendarEvent(
  { date: "2027-01-08", time: "14:30", durationMin: 40 },
  "Fade",
  "Jun",
);

describe("calendar links", () => {
  it("converts Manila time to UTC for Google Calendar", () => {
    expect(googleCalendarUrl(event)).toContain(
      "dates=20270108T063000Z%2F20270108T071000Z",
    );
  });

  it("writes an .ics file with the same start and end", () => {
    const ics = icsFile(event, "AB12CD");
    expect(ics).toContain("DTSTART:20270108T063000Z");
    expect(ics).toContain("DTEND:20270108T071000Z");
    expect(ics).toContain("UID:AB12CD@dailygrind");
  });
});
