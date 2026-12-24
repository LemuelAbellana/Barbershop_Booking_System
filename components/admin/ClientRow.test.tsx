import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ClientRow } from "./ClientRow";

vi.mock("@/lib/data", () => ({ data: {} }));

const client = {
  id: "c1",
  name: "Carlo D.",
  phone: "09171234567",
  isBlocked: false,
  visits: 2,
};

describe("ClientRow", () => {
  it("says why the system blocked someone", () => {
    render(
      <ClientRow
        client={{ ...client, isBlocked: true, blockedBy: "no-shows" }}
      />,
    );
    expect(screen.getByText("Blocked after 3 no-shows")).toBeInTheDocument();
  });

  it("opens the note box when asked", async () => {
    const user = userEvent.setup();
    render(<ClientRow client={client} />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Add note/ }));
    expect(screen.getByLabelText("Note for Carlo D.")).toHaveFocus();
  });
});
