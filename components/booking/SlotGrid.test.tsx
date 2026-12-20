import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SlotGrid } from "./SlotGrid";

const slots = [
  { time: "10:00", barberIds: ["jun"] },
  { time: "10:30", barberIds: ["jun"] },
  { time: "13:00", barberIds: ["jun"] },
];

afterEach(cleanup);

describe("SlotGrid", () => {
  it("groups times by part of the day", () => {
    render(
      <SlotGrid
        slots={slots}
        selectedTime={undefined}
        legend="Times"
        onSelect={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Morning" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Afternoon" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Evening" })).toBeNull();
  });

  it("picks a time with the keyboard", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <SlotGrid
        slots={slots}
        selectedTime={undefined}
        legend="Times"
        onSelect={onSelect}
      />,
    );

    await user.tab();
    await user.keyboard(" ");
    expect(onSelect).toHaveBeenLastCalledWith("10:00");

    await user.keyboard("{ArrowRight}");
    expect(onSelect).toHaveBeenLastCalledWith("10:30");
  });

  it("marks the chosen time as checked", () => {
    render(
      <SlotGrid
        slots={slots}
        selectedTime="13:00"
        legend="Times"
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "1:00 PM" })).toBeChecked();
  });
});
