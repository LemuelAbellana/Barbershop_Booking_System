import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StepProgress } from "./StepProgress";

afterEach(cleanup);

describe("StepProgress", () => {
  it("marks only the current step for screen readers", () => {
    render(<StepProgress current={3} hrefFor={(n) => `/book?step=${n}`} />);
    const current = document.querySelectorAll('[aria-current="step"]');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Time");
  });

  it("links finished steps and leaves later ones as plain text", () => {
    render(<StepProgress current={3} hrefFor={(n) => `/book?step=${n}`} />);
    expect(screen.getByRole("link", { name: /Service/ })).toHaveAttribute(
      "href",
      "/book?step=1",
    );
    expect(screen.getByRole("link", { name: /Barber/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Details/ })).toBeNull();
  });
});
