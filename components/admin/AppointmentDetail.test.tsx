import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { data } from "@/lib/data";
import type { Booking } from "@/lib/types";
import { AppointmentDetail } from "./AppointmentDetail";

vi.mock("@/lib/data", () => ({
  data: {
    cancelBooking: vi.fn(async () => ({})),
    getSettings: vi.fn(async () => ({ cancellationHours: 2 })),
  },
}));
afterEach(cleanup);

const booking: Booking = {
  id: "b1",
  serviceId: "fade",
  barberId: "jun",
  date: "2099-01-05",
  time: "10:00",
  durationMin: 40,
  price: 100,
  status: "confirmed",
  customerName: "Carlo D.",
  phone: "09170000001",
  createdAt: "2026-12-25T00:00:00Z",
};
const show = (patch: Partial<Booking> = {}) => {
  const onUpdated = vi.fn();
  render(
    <AppointmentDetail
      booking={{ ...booking, ...patch }}
      barbers={[]}
      services={[]}
      onClose={() => {}}
      onUpdated={onUpdated}
    />,
  );
  return onUpdated;
};

it("lets the owner cancel an upcoming booking after a question", async () => {
  const user = userEvent.setup();
  const onUpdated = show();
  await user.click(screen.getByRole("button", { name: "Cancel booking" }));
  expect(await screen.findByText(/Carlo D. gets a text/)).toBeInTheDocument();
  expect(data.cancelBooking).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Cancel booking" }));
  expect(data.cancelBooking).toHaveBeenCalledWith("b1");
  await vi.waitFor(() => expect(onUpdated).toHaveBeenCalled());
});

it("offers no cancel for a booking that is past or done", () => {
  show({ date: "2020-01-06" });
  expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
  cleanup();
  show({ status: "done" });
  expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
});
