import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DetailsForm } from "./DetailsForm";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe("DetailsForm", () => {
  it("shows errors as text under the fields and links them to the inputs", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<DetailsForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    const name = screen.getByRole("textbox", { name: "Full name" });
    expect(await screen.findByText("Enter your full name.")).toBeVisible();
    expect(name).toBeInvalid();
    expect(name).toHaveAccessibleDescription("Enter your full name.");
    expect(
      screen.getByText(/Enter a Philippine mobile number/),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("sends the details when they are valid", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<DetailsForm onSubmit={onSubmit} />);

    await user.type(
      screen.getByRole("textbox", { name: "Full name" }),
      "Carlo Dela Cruz",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Mobile number" }),
      "0917 555 0101",
    );
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      fullName: "Carlo Dela Cruz",
      phone: "0917 555 0101",
    });
  });

  it("keeps the button disabled while the page changes", () => {
    render(<DetailsForm onSubmit={vi.fn()} isLocked />);
    expect(
      screen.getByRole("button", { name: "Confirm booking" }),
    ).toBeDisabled();
  });

  it("brings back what was typed after going away to pick another time", async () => {
    const user = userEvent.setup();
    const first = render(<DetailsForm onSubmit={vi.fn()} />);
    await user.type(
      screen.getByRole("textbox", { name: "Mobile number" }),
      "0917 55",
    );
    first.unmount();

    render(<DetailsForm onSubmit={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: "Mobile number" })).toHaveValue(
      "0917 55",
    );
  });
});
