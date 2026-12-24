import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "./LoginForm";

vi.mock("@/app/login/actions", () => ({
  signIn: vi.fn(async () => ({ error: "Wrong password." })),
}));

describe("LoginForm", () => {
  it("shows the error at the field and can be filled by a password manager", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const field = screen.getByLabelText("Password");
    expect(field).toHaveAttribute("autocomplete", "current-password");

    await user.type(field, "nope");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Wrong password.",
    );
    expect(field).toHaveFocus();
  });
});
