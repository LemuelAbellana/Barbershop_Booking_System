import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { data } from "@/lib/data";
import { TextsView } from "./TextsView";

vi.mock("@/lib/data", () => ({
  data: {
    listMessages: vi.fn(async () => ({
      isLive: false,
      messages: [
        {
          id: 1,
          kind: "pick-new-time",
          phone: "09171234567",
          body: "Pick a new time",
          status: "failed",
          createdAt: "2027-01-01T01:00:00Z",
        },
        {
          id: 2,
          kind: "reminder",
          phone: "09170000000",
          body: "See you",
          status: "recorded",
          createdAt: "2027-01-01T01:00:00Z",
        },
      ],
    })),
    retryMessage: vi.fn(async () => {}),
  },
}));

describe("TextsView", () => {
  it("warns that nothing is sent, and resends a failed text", async () => {
    const user = userEvent.setup();
    render(<TextsView />);
    expect(await screen.findByText(/SEMAPHORE_API_KEY/)).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("Recorded, not sent")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Send again/ }));
    expect(data.retryMessage).toHaveBeenCalledWith(1);
  });
});
