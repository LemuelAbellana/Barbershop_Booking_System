import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { QueueEntry } from "@/lib/types";
import { QueueView } from "./QueueView";

const getQueue = vi.fn();
vi.mock("@/lib/data", () => ({
  data: { getQueue: (...args: unknown[]) => getQueue(...args) },
}));

const opening = {
  hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    open: "00:00",
    close: "23:59",
  })),
  closedDates: [],
};
const entry = (id: string, name: string): QueueEntry => ({
  id,
  name,
  serviceId: "cut",
  barberId: "any",
  estimatedWaitMin: 0,
});

beforeEach(() => {
  localStorage.clear();
  getQueue.mockReset();
});

describe("QueueView", () => {
  it("says so when the visitor is first in line", async () => {
    localStorage.setItem("dg-queue-entry", "Q1");
    getQueue.mockResolvedValue({
      entries: [entry("Q1", "Carlo"), entry("x", "Ben")],
      newcomerWaitMin: 30,
    });
    render(<QueueView services={[]} opening={opening} />);

    expect(await screen.findByText("You're next")).toBeVisible();
    expect(
      screen.getByText("Please come to the shop now, Carlo."),
    ).toBeVisible();
    expect(getQueue).toHaveBeenCalledWith("Q1");
  });

  it("shows the shop's wait to a newcomer", async () => {
    getQueue.mockResolvedValue({
      entries: [entry("x", "Ben")],
      newcomerWaitMin: 25,
    });
    render(<QueueView services={[]} opening={opening} />);

    expect(await screen.findByText("1 ahead · about 25 min")).toBeVisible();
    expect(getQueue).toHaveBeenCalledWith();
  });
});
