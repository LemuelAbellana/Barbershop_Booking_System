import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { addDays, toShopDate } from "@/lib/format";
import { ConfirmedView } from "./ConfirmedView";

// jsdom has no SVG path lengths, which the check mark draw needs.
vi.mock("@/lib/motion/useCheckDraw", () => ({ useCheckDraw: () => {} }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("id=B1"),
}));
vi.mock("@/lib/data", () => ({
  data: {
    getBooking: () =>
      Promise.resolve({
        id: "B1",
        serviceId: "cut",
        barberId: "jun",
        date: addDays(toShopDate(new Date()), 5),
        time: "10:00",
        durationMin: 30,
        price: 100,
        status: "confirmed",
        customerName: "Carlo Dela Cruz",
        phone: "09175550101",
        createdAt: "2027-01-01T00:00:00Z",
      }),
    getServices: () => Promise.resolve([{ id: "cut", name: "Haircut" }]),
    getBarbers: () => Promise.resolve([{ id: "jun", name: "Jun" }]),
    getSettings: () => Promise.resolve({ cancellationHours: 2 }),
  },
}));

describe("ConfirmedView", () => {
  it("says which number the change-or-cancel link is going to", async () => {
    render(<ConfirmedView />);

    const heading = await screen.findByRole("heading", {
      name: "You're booked, Carlo",
    });
    await vi.waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText(/link to change or cancel/)).toHaveTextContent(
      "0917 555 0101",
    );
    expect(
      screen.getByRole("link", { name: "Manage booking" }),
    ).toHaveAttribute("href", "/booking/B1");
  });
});
