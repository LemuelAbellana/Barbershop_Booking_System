import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Service } from "@/lib/types";
import { JoinQueueForm } from "./JoinQueueForm";

const joinQueue = vi.fn();
vi.mock("@/lib/data", () => ({
  data: { joinQueue: (input: unknown) => joinQueue(input) },
}));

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

  it("keeps what was typed when the shop refuses, then joins only once", async () => {
    joinQueue
      .mockRejectedValueOnce(new Error("We're closed right now."))
      .mockResolvedValue({ id: "Q1" });
    const onJoined = vi.fn();
    const user = userEvent.setup();
    render(<JoinQueueForm services={services} onJoined={onJoined} />);

    const name = screen.getByRole("textbox", { name: "Your name" });
    const phone = screen.getByRole("textbox", { name: /Mobile number/ });
    await user.type(name, "Carlo");
    await user.selectOptions(screen.getByRole("combobox"), "cut");
    await user.type(phone, "123");
    const button = screen.getByRole("button", { name: "Join the queue" });
    await user.click(button);
    expect(
      await screen.findByText(/Enter a Philippine mobile number/),
    ).toBeVisible();

    await user.clear(phone);
    await user.type(phone, "0917 555 0101");
    await user.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We're closed right now.",
    );
    expect(name).toHaveValue("Carlo");
    expect(phone).toHaveValue("0917 555 0101");

    await user.dblClick(button);
    expect(joinQueue).toHaveBeenCalledTimes(2);
    expect(onJoined).toHaveBeenCalledOnce();
  });
});
