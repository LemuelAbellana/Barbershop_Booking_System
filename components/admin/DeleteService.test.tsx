import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { data } from "@/lib/data";
import type { Service } from "@/lib/types";
import { DeleteService } from "./DeleteService";

vi.mock("@/lib/data", () => ({
  data: { deleteService: vi.fn(async () => {}) },
}));

it("asks before it deletes", async () => {
  const user = userEvent.setup();
  const onDeleted = vi.fn();
  const service = { id: "fade", name: "Fade" } as Service;
  render(<DeleteService service={service} onDeleted={onDeleted} />);
  await user.click(screen.getByRole("button", { name: "Delete service" }));
  await screen.findByRole("heading", { name: "Delete Fade?" });
  expect(data.deleteService).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Delete service" }));
  expect(data.deleteService).toHaveBeenCalledWith("fade");
  await vi.waitFor(() => expect(onDeleted).toHaveBeenCalled());
});
