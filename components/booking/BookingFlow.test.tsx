import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { addDays, toShopDate } from "@/lib/format";
import { BookingFlow } from "./BookingFlow";

const day = addDays(toShopDate(new Date()), 2);

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("@/lib/data", () => ({
  data: {
    getServices: () =>
      Promise.resolve([
        {
          id: "cut",
          name: "Haircut",
          category: "Haircuts",
          description: "x",
          price: 100,
          durationMin: 30,
          isPopular: false,
          depositRequired: false,
        },
      ]),
    getBarbers: () =>
      Promise.resolve([{ id: "jun", name: "Jun", serviceIds: ["cut"] }]),
    getSettings: () => Promise.resolve({ cancellationHours: 2 }),
    getAvailability: () =>
      Promise.resolve([
        {
          date: day,
          status: "open",
          slots: [{ time: "11:00", barberIds: ["jun"] }],
        },
      ]),
  },
}));

beforeAll(() => {
  window.scrollTo = vi.fn();
});

describe("BookingFlow from a waitlist text", () => {
  it("says a taken time is gone and shows the other free times", async () => {
    window.history.replaceState(
      null,
      "",
      `/book?service=cut&barber=jun&date=${day}&time=10:00`,
    );
    const { rerender } = render(<BookingFlow />);
    // Next re-renders when the URL changes; the mocked hook needs a nudge.
    await vi.waitFor(() => expect(window.location.search).toContain("step=3"));
    rerender(<BookingFlow />);

    // In the document, not "visible": the step is still fading in.
    expect(
      screen.getByText(/that time isn't free any more/),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "11:00 AM" })).not.toBeChecked();
  });

  it("opens step 3 on the linked day when the link has no time", async () => {
    window.history.replaceState(
      null,
      "",
      `/book?service=cut&barber=any&date=${day}`,
    );
    render(<BookingFlow />);

    expect(
      await screen.findByRole("radio", { name: "11:00 AM" }),
    ).toBeVisible();
  });
});
