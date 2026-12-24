import { cleanup, render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { afterEach, expect, it, vi } from "vitest";

import { NavLinks } from "./NavLinks";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
afterEach(cleanup);

it("underlines the page you are on, also below it", () => {
  vi.mocked(usePathname).mockReturnValue("/barbers/jun");
  render(<NavLinks />);
  expect(screen.getByRole("link", { current: "page" })).toHaveAttribute(
    "href",
    "/barbers",
  );
});

it("still shows the links while the address is unknown", () => {
  const unknown = new Promise<string>(() => {});
  vi.mocked(usePathname).mockImplementation(() => {
    // What Next.js does while it rebuilds a page with a variable address.
    throw unknown;
  });
  render(<NavLinks />);
  expect(screen.getAllByRole("link").length).toBeGreaterThan(2);
  expect(screen.queryByRole("link", { current: "page" })).toBeNull();
});
