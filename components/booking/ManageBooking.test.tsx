import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addDays, toShopDate } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { ManageBooking } from "./ManageBooking";

const getBooking = vi.fn();
const getServices = vi.fn();
const getBarbers = vi.fn();
const getAvailability = vi.fn();
vi.mock("@/lib/data", () => ({
  data: {
    getBooking: () => getBooking(),
    getServices: () => getServices(),
    getBarbers: () => getBarbers(),
    getSettings: () => Promise.resolve({ cancellationHours: 2 }),
    getAvailability: () => getAvailability(),
  },
}));

const booking = (patch: Partial<Booking>): Booking => ({
  id: "B1",
  serviceId: "cut",
  barberId: "jun",
  date: addDays(toShopDate(new Date()), 2),
  time: "10:00",
  durationMin: 30,
  price: 100,
  status: "confirmed",
  customerName: "Carlo D",
  phone: "09175550101",
  createdAt: "2027-01-01T00:00:00Z",
  ...patch,
});

beforeEach(() => {
  getServices.mockResolvedValue([{ id: "cut", name: "Haircut" }]);
  getBarbers.mockResolvedValue([
    { id: "jun", name: "Jun", serviceIds: ["cut"] },
  ]);
  getAvailability.mockReturnValue(new Promise(() => {}));
});

describe("ManageBooking", () => {
  it("starts with any barber when theirs stopped doing it, and has no waitlist for a deleted service", async () => {
    const date = booking({}).date;
    getServices.mockResolvedValue([
      { id: "cut", name: "Haircut", isDeleted: true },
    ]);
    getBarbers.mockResolvedValue([{ id: "jun", name: "Jun", serviceIds: [] }]);
    getBooking.mockResolvedValue(booking({}));
    getAvailability.mockResolvedValue([{ date, status: "full", slots: [] }]);
    const user = userEvent.setup();
    render(<ManageBooking id="B1" />);
    await user.click(
      await screen.findByRole("button", { name: "Reschedule booking" }),
    );
    expect(await screen.findByText(/is fully booked\.$/)).toBeVisible();
    expect(screen.queryByRole("button", { name: /waitlist/i })).toBeNull();
    expect(screen.getByRole("link", { name: /^Call/ })).toBeVisible();
  });

  it("offers to move or cancel an upcoming booking", async () => {
    getBooking.mockResolvedValue(booking({}));
    const user = userEvent.setup();
    render(<ManageBooking id="B1" />);

    expect(
      await screen.findByRole("button", { name: "Cancel booking" }),
    ).toBeEnabled();
    await user.click(
      screen.getByRole("button", { name: "Reschedule booking" }),
    );
    expect(
      screen.getByRole("heading", { name: "Pick a new time" }),
    ).toHaveFocus();
  });

  it.each([
    ["no-show", {}, "Marked as a no-show."],
    ["arrived", {}, "You're checked in."],
    ["confirmed", { date: "2026-01-05" }, "This time has passed."],
  ] as const)(
    "only offers to book again for a %s booking",
    async (status, patch, line) => {
      getBooking.mockResolvedValue(booking({ status, ...patch }));
      render(<ManageBooking id="B1" />);

      expect(await screen.findByText(line)).toBeVisible();
      expect(screen.getByRole("link", { name: "Book again" })).toHaveAttribute(
        "href",
        "/book?service=cut&barber=jun",
      );
      expect(
        screen.queryByRole("button", { name: /Reschedule|Cancel/ }),
      ).toBeNull();
    },
  );

  it("says why and leads with moving when the barber is off that day", async () => {
    getBooking.mockResolvedValue(booking({ needsNewTime: true }));
    render(<ManageBooking id="B1" />);

    expect(await screen.findByText(/we can't take you on/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Pick a new time" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Cancel booking" }),
    ).toBeEnabled();
  });
});
