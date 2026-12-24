import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { data } from "@/lib/data";
import { toShopDate } from "@/lib/format";
import type { Attention, Booking } from "@/lib/types";
import { TodayView } from "./TodayView";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));
vi.mock("@/lib/data", () => ({
  data: {
    listAppointments: vi.fn(),
    getBarberStats: vi.fn(),
    getBarbers: vi.fn(),
    getServices: vi.fn(),
    getSettings: vi.fn(async () => ({ cancellationHours: 2 })),
    getAttention: vi.fn(),
    getQueue: vi.fn(),
    listTimeOff: vi.fn(),
    updateBookingStatus: vi.fn(),
    retryMessage: vi.fn(),
    serveWalkIn: vi.fn(),
  },
}));

const mock = vi.mocked(data);
const booking: Booking = {
  id: "b1",
  barberId: "mark",
  serviceId: "fade",
  date: toShopDate(new Date()),
  time: "09:00",
  durationMin: 30,
  price: 150,
  status: "confirmed",
  customerName: "Carlo D.",
  phone: "09171234567",
  createdAt: "2027-01-01T00:00:00Z",
};

beforeAll(() => {
  window.matchMedia = (query) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
});

beforeEach(() => {
  vi.clearAllMocks();
  mock.listAppointments.mockResolvedValue([booking]);
  mock.getBarberStats.mockResolvedValue([
    { barberId: "mark", bookings: 1, revenue: 150, noShows: 0 },
  ]);
  mock.getBarbers.mockResolvedValue([
    {
      id: "mark",
      slug: "mark",
      name: "Mark",
      specialty: "",
      bio: "",
      rating: 5,
      reviewCount: 1,
      daysOff: [],
      lunchStart: "12:00",
      serviceIds: ["fade"],
    },
  ]);
  mock.getServices.mockResolvedValue([]);
  mock.getAttention.mockResolvedValue([]);
  mock.getQueue.mockResolvedValue({
    newcomerWaitMin: 20,
    entries: [
      {
        id: "q1",
        name: "Randy",
        serviceId: "fade",
        barberId: "any",
        estimatedWaitMin: 0,
      },
    ],
  });
  mock.listTimeOff.mockResolvedValue([]);
});

const refresh = () => document.dispatchEvent(new Event("visibilitychange"));

describe("TodayView", () => {
  it("sums up the day and says when nothing needs the owner", async () => {
    render(<TodayView />);
    expect(await screen.findByText("Nothing needs you.")).toBeInTheDocument();
    expect(screen.getByText("booking left").parentElement).toHaveTextContent(
      "1 booking left",
    );
    expect(screen.getByText("booked").parentElement).toHaveTextContent("150");
  });

  it("fixes an unmarked booking where it is listed", async () => {
    const user = userEvent.setup();
    mock.getAttention
      .mockResolvedValueOnce([{ kind: "unmarked", booking }])
      .mockResolvedValue([]);
    mock.updateBookingStatus.mockResolvedValue({ ...booking, status: "done" });
    render(<TodayView />);

    await user.click(
      await screen.findByRole("button", { name: "Done, Carlo D." }),
    );
    expect(mock.updateBookingStatus).toHaveBeenCalledWith("b1", "done");
    expect(await screen.findByText("Nothing needs you.")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith(
      "Carlo D. marked done.",
      expect.objectContaining({ action: expect.anything() }),
    );
  });

  it("marks a whole morning in one tap, and one Undo takes it back", async () => {
    const user = userEvent.setup();
    const bookings = ["a", "b", "c", "d", "e", "f", "g"].map((id) => ({
      ...booking,
      id,
      customerName: `Client ${id}`,
    }));
    mock.getAttention.mockResolvedValue(
      bookings.map((b) => ({ kind: "unmarked", booking: b })),
    );
    render(<TodayView />);

    await screen.findByRole("button", { name: "Done, Client a" });
    expect(screen.getAllByRole("button", { name: /^Done,/ })).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "Show all 7" }));
    expect(screen.getAllByRole("button", { name: /^Done,/ })).toHaveLength(7);

    await user.click(
      screen.getByRole("button", {
        name: "Everyone came: mark all 7 done",
      }),
    );
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(mock.updateBookingStatus.mock.calls).toEqual(
      bookings.map((b) => [b.id, "done"]),
    );

    mock.updateBookingStatus.mockClear();
    const options = vi.mocked(toast.success).mock.calls[0]?.[1];
    const action = options?.action as unknown as { onClick: () => void };
    action.onClick();
    await vi.waitFor(() =>
      expect(mock.updateBookingStatus.mock.calls).toEqual(
        bookings.map((b) => [b.id, "confirmed"]),
      ),
    );
  });

  it("says how many are left when one fails", async () => {
    const user = userEvent.setup();
    mock.getAttention.mockResolvedValue(
      ["a", "b", "c"].map((id) => ({
        kind: "unmarked",
        booking: { ...booking, id },
      })),
    );
    mock.updateBookingStatus
      .mockResolvedValueOnce({ ...booking, status: "done" })
      .mockRejectedValueOnce(new Error("Try again."));
    render(<TodayView />);
    await user.click(
      await screen.findByRole("button", { name: /mark all 3 done/ }),
    );
    expect(toast.error).toHaveBeenCalledWith(
      "1 marked done, 2 left. Try again.",
      expect.anything(),
    );
  });

  it("shortens a long list of clients to move, and shows all on request", async () => {
    mock.getAttention.mockResolvedValue(
      Array.from({ length: 7 }, (_, i) => ({
        kind: "shop-closed" as const,
        booking: { ...booking, id: `b${i}` },
      })),
    );
    const user = userEvent.setup();
    render(<TodayView />);
    const moves = () => screen.getAllByRole("link", { name: /Move booking/ });
    const more = await screen.findByRole("button", { name: "Show all 7" });
    expect(moves()).toHaveLength(5);
    await user.click(more);
    expect(moves()).toHaveLength(7);
  });

  it("offers a new time and a resend, with no empty call link", async () => {
    const items: Attention[] = [
      { kind: "barber-off", booking: { ...booking, phone: "" } },
      {
        kind: "text-failed",
        message: {
          id: 7,
          kind: "reminder",
          phone: "09179999999",
          body: "See you",
          status: "failed",
          createdAt: "2027-01-01T01:00:00Z",
        },
      },
    ];
    mock.getAttention.mockResolvedValue(items);
    const user = userEvent.setup();
    render(<TodayView />);

    const needs = await screen.findByRole("region", { name: /Needs you/ });
    expect(
      within(needs).getByRole("link", { name: "Move booking, Carlo D." }),
    ).toHaveAttribute("href", "/booking/b1");
    expect(within(needs).getAllByRole("link", { name: /Call/ })).toHaveLength(
      1,
    );
    await user.click(within(needs).getByRole("button", { name: /Send again/ }));
    expect(mock.retryMessage).toHaveBeenCalledWith(7);
  });

  it("says who took the walk-in, and shows the message when nobody is free", async () => {
    const user = userEvent.setup();
    mock.serveWalkIn
      .mockRejectedValueOnce(new Error("Every barber is busy right now."))
      .mockResolvedValue({ ...booking, status: "arrived" });
    render(<TodayView />);
    const serve = await screen.findByRole("button", { name: "Serve, Randy" });

    await user.click(serve);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Every barber is busy",
    );
    await user.click(serve);
    expect(toast.success).toHaveBeenCalledWith("Randy is with Mark.");
    expect(mock.listAppointments).toHaveBeenCalledTimes(2);
  });

  it("opens a later booking in a drawer that a refresh leaves open", async () => {
    const user = userEvent.setup();
    mock.listAppointments.mockResolvedValue([{ ...booking, time: "23:59" }]);
    render(<TodayView />);
    await user.click(
      await screen.findByRole("button", { name: /11:59 PM\s*Carlo D\./ }),
    );
    const drawer = await screen.findByRole("dialog");

    mock.listAppointments.mockResolvedValue([]);
    refresh();
    await vi.waitFor(() =>
      expect(mock.listAppointments).toHaveBeenCalledTimes(2),
    );
    expect(drawer).toBeInTheDocument();
  });

  it("keeps the dialog and what is typed through a refresh", async () => {
    const user = userEvent.setup();
    render(<TodayView />);
    await user.click(
      await screen.findByRole("button", { name: "Barber out today" }),
    );
    const reason = await screen.findByLabelText("Reason (optional)");
    await user.type(reason, "Flu");

    mock.listAppointments.mockResolvedValue([]);
    refresh();
    await vi.waitFor(() =>
      expect(mock.listAppointments).toHaveBeenCalledTimes(2),
    );
    expect(reason).toHaveValue("Flu");
    expect(reason).toHaveFocus();
    expect(screen.getByLabelText("First day")).toHaveValue(booking.date);
  });
});
