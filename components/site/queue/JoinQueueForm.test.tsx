import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Service } from "@/lib/types";
import { JoinQueueForm } from "./JoinQueueForm";

afterEach(cleanup);

const services: Service[] = [
  {
    id: "cut",
    name: "Haircut",
    category: "Haircuts",
    description: "x",
    price: 250,
    durationMin: 30,
    isPopular: false,
    depositRequired: false,
  },
];

describe("JoinQueueForm", () => {
  it("tells the visitor what to fix and does not join", async () => {
    const onJoined = vi.fn();
    const user = userEvent.setup();
    render(<JoinQueueForm services={services} onJoined={onJoined} />);

    await user.click(screen.getByRole("button", { name: "Join the queue" }));

    expect(await screen.findByText("Enter your full name.")).toBeVisible();
    expect(screen.getByText("Choose a service.")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Your name" })).toBeInvalid();
    expect(onJoined).not.toHaveBeenCalled();
  });
});
