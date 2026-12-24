import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { data } from "@/lib/data";
import { impactText } from "./TimeOffConfirm";
import { TimeOffDialog } from "./TimeOffDialog";
import { groupTimeOff } from "./TimeOffSection";

vi.mock("@/lib/data", () => ({
  data: {
    previewTimeOff: vi.fn(async () => ({ moved: 3, toRebook: 1 })),
    addTimeOff: vi.fn(async () => ({ moved: 3, toRebook: 1 })),
    listMessages: vi.fn(async () => ({ isLive: false, messages: [] })),
  },
}));

describe("TimeOffDialog", () => {
  it("says what will happen before it saves", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(
      <TimeOffDialog
        open
        barbers={[]}
        today="2027-01-04"
        startToday
        onClose={() => {}}
        onSaved={onSaved}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Check what happens" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Pick a barber or the whole shop.",
    );

    await user.click(screen.getByRole("combobox", { name: "Who is off" }));
    await user.click(await screen.findByRole("option", { name: "Whole shop" }));
    await user.click(
      screen.getByRole("button", { name: "Check what happens" }),
    );

    expect(
      await screen.findByText(
        "3 clients move to another barber. 1 client needs a new time.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/call these clients/)).toBeInTheDocument();
    expect(data.addTimeOff).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Confirm time off" }));
    expect(data.addTimeOff).toHaveBeenCalledWith({
      barberId: "shop",
      from: "2027-01-04",
      to: "2027-01-04",
      reason: undefined,
    });
    expect(onSaved).toHaveBeenCalled();
  });

  it("promises texts only when they are really sent", () => {
    const impact = { moved: 1, toRebook: 2 };
    expect(impactText(impact)).toBe(
      "1 client moves to another barber and gets a text. 2 clients get a text to pick a new time.",
    );
    expect(impactText(impact, false)).not.toContain("text");
  });

  it("says so when nobody is affected", () => {
    expect(impactText({ moved: 0, toRebook: 0 })).toBe(
      "No bookings are affected.",
    );
  });
});

describe("groupTimeOff", () => {
  it("joins days in a row for one person, and only those", () => {
    const groups = groupTimeOff([
      { id: 3, barberId: "mark", date: "2027-02-01" },
      { id: 1, barberId: "mark", date: "2027-01-31" },
      { id: 2, barberId: "shop", date: "2027-02-01" },
      { id: 4, barberId: "mark", date: "2027-02-03" },
    ]);
    expect(groups.map((g) => [g.barberId, g.from, g.to, g.ids])).toEqual([
      ["mark", "2027-01-31", "2027-02-01", [1, 3]],
      ["shop", "2027-02-01", "2027-02-01", [2]],
      ["mark", "2027-02-03", "2027-02-03", [4]],
    ]);
  });
});
