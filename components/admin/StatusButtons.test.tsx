import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { BookingStatus } from "@/lib/types";
import { Toaster } from "@/components/ui/sonner";
import { StatusButtons } from "./StatusButtons";

vi.mock("@/lib/data", () => ({
  data: {
    updateBookingStatus: vi.fn(async (_id: string, status: BookingStatus) => ({
      id: "b1",
      status,
    })),
  },
}));

const booking = {
  id: "b1",
  status: "confirmed",
  customerName: "Carlo D.",
} as const;

describe("StatusButtons", () => {
  afterEach(() => {
    cleanup();
    toast.dismiss();
  });

  it("moves from Arrived to Done and updates the label", async () => {
    const user = userEvent.setup();
    const onUpdated = vi.fn();
    render(<StatusButtons booking={booking} onUpdated={onUpdated} />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Confirmed");

    await user.click(screen.getByRole("button", { name: "Arrived" }));
    await vi.waitFor(() => expect(status).toHaveTextContent("Arrived"));

    await user.click(screen.getByRole("button", { name: "Done" }));
    await vi.waitFor(() => expect(status).toHaveTextContent("Done"));
    expect(screen.getByRole("button", { name: "Done" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(onUpdated).toHaveBeenCalledTimes(2);
  });

  it("offers an undo that goes back to the status before", async () => {
    const user = userEvent.setup();
    render(
      <>
        <StatusButtons booking={{ ...booking, status: "arrived" }} />
        <Toaster />
      </>,
    );
    const status = screen.getByRole("status");
    await user.click(screen.getByRole("button", { name: "No-show" }));
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await vi.waitFor(() =>
      expect(within(status).getByText("Arrived")).toBeInTheDocument(),
    );
  });

  it("keeps only the newest undo", async () => {
    const user = userEvent.setup();
    render(
      <>
        <StatusButtons booking={booking} />
        <Toaster />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Arrived" }));
    await screen.findByText("Carlo D.: Arrived");
    await user.click(screen.getByRole("button", { name: "Done" }));
    await screen.findByText("Carlo D.: Done");
    await vi.waitFor(() =>
      expect(screen.queryByText("Carlo D.: Arrived")).toBeNull(),
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Arrived"),
    );
  });

  it("goes back to Confirmed when the active button is pressed again", async () => {
    const user = userEvent.setup();
    render(<StatusButtons booking={booking} />);
    await user.click(screen.getByRole("button", { name: "No-show" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("No-show"),
    );
    await user.click(screen.getByRole("button", { name: "No-show" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Confirmed"),
    );
  });
});
