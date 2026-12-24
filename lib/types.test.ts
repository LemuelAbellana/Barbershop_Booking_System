import { describe, expect, it } from "vitest";
import {
  bookingParamsSchema,
  clientNoteSchema,
  detailsSchema,
  normalizePhone,
  serviceInputSchema,
} from "@/lib/types";

const valid = { fullName: "Carlo Dela Cruz", phone: "0917 000 0000" };

describe("detailsSchema", () => {
  it("takes real names and refuses web and email addresses", () => {
    const isName = (fullName: string) =>
      detailsSchema.safeParse({ ...valid, fullName }).success;
    for (const name of [
      "Juan Dela Cruz Jr.",
      "Ma. Niña O'Brien-Santos",
      "J.R. Cruz",
      "John 3rd",
    ])
      expect(isName(name), name).toBe(true);
    for (const name of ["evil.com", "me@evil", "http://x", "<b>hi</b>"])
      expect(isName(name), name).toBe(false);
  });

  it("accepts a name and a Philippine mobile number", () => {
    expect(detailsSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts +63 and 63 prefixes", () => {
    expect(
      detailsSchema.safeParse({ ...valid, phone: "+63 917 000 0000" }).success,
    ).toBe(true);
    expect(
      detailsSchema.safeParse({ ...valid, phone: "639170000000" }).success,
    ).toBe(true);
  });

  it("needs a full name", () => {
    const result = detailsSchema.safeParse({ ...valid, fullName: "  " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Enter your full name.");
  });

  it("rejects a bad phone with a message that says what to do", () => {
    for (const phone of ["", "12345", "0817 000 0000", "09170000"]) {
      const result = detailsSchema.safeParse({ ...valid, phone });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toContain(
        "Philippine mobile number",
      );
    }
  });

  it("treats email as optional but checks it when present", () => {
    expect(detailsSchema.safeParse({ ...valid, email: "" }).success).toBe(true);
    expect(
      detailsSchema.safeParse({ ...valid, email: undefined }).success,
    ).toBe(true);
    expect(detailsSchema.safeParse({ ...valid, email: "a@b.co" }).success).toBe(
      true,
    );
    expect(
      detailsSchema.safeParse({ ...valid, email: "not-an-email" }).success,
    ).toBe(false);
  });

  it("keeps notes optional and short", () => {
    expect(
      detailsSchema.safeParse({ ...valid, notes: "Low fade please" }).success,
    ).toBe(true);
    expect(
      detailsSchema.safeParse({ ...valid, notes: "x".repeat(301) }).success,
    ).toBe(false);
  });
});

describe("normalizePhone", () => {
  it("turns every accepted format into 09XXXXXXXXX", () => {
    expect(normalizePhone("+63 917-000-0000")).toBe("09170000000");
    expect(normalizePhone("0917 000 0000")).toBe("09170000000");
  });
});

describe("bookingParamsSchema", () => {
  it("drops bad values so the page can fall back a step", () => {
    expect(
      bookingParamsSchema.parse({
        service: "fade",
        date: "tomorrow",
        time: "25:99",
      }),
    ).toEqual({
      service: "fade",
      date: undefined,
      time: undefined,
      barber: undefined,
    });
  });
});

describe("dates and limits", () => {
  it("drops dates that do not exist", () => {
    for (const date of ["2027-13-01", "2027-02-31", "2027-00-10"]) {
      expect(bookingParamsSchema.parse({ date }).date).toBeUndefined();
    }
    expect(bookingParamsSchema.parse({ date: "2028-02-29" }).date).toBe(
      "2028-02-29",
    );
  });

  it("caps name, service text, price and notes", () => {
    expect(
      detailsSchema.safeParse({ ...valid, fullName: "A".repeat(81) }).success,
    ).toBe(false);
    const service = {
      name: "Taper",
      category: "Haircuts",
      description: "Short.",
      price: 100,
      durationMin: 30,
      isPopular: false,
      depositRequired: false,
      barberIds: ["jun"],
    };
    expect(serviceInputSchema.safeParse(service).success).toBe(true);
    for (const bad of [
      { name: "A".repeat(81) },
      { description: "A".repeat(301) },
      { price: 10001 },
      { barberIds: [] },
    ]) {
      expect(serviceInputSchema.safeParse({ ...service, ...bad }).success).toBe(
        false,
      );
    }
    expect(clientNoteSchema.safeParse("A".repeat(301)).success).toBe(false);
    expect(clientNoteSchema.parse("  hi  ")).toBe("hi");
  });
});
