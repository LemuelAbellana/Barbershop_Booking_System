import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { data } from "@/lib/data";
import type { Barber, Service } from "@/lib/types";
import { ServiceForm } from "./ServiceForm";

vi.mock("@/lib/data", () => ({ data: { saveService: vi.fn(async () => {}) } }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const barbers = [
  { id: "jun", name: "Jun", serviceIds: ["fade"] },
  { id: "rico", name: "Rico", serviceIds: [] as string[] },
] as Barber[];

const show = (service?: Service) => {
  const onSaved = vi.fn();
  render(
    <Dialog open>
      <DialogContent>
        <ServiceForm
          service={service}
          barbers={barbers}
          canRequireDeposit={false}
          onClose={() => {}}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>,
  );
  return onSaved;
};

const fade: Service = {
  id: "fade",
  name: "Fade",
  category: "Haircuts",
  description: "Clean fade.",
  price: 300,
  durationMin: 40,
  isPopular: false,
  depositRequired: false,
};

it("saves which barbers do it, and needs at least one", async () => {
  const user = userEvent.setup();
  const onSaved = show(fade);
  await user.click(screen.getByRole("checkbox", { name: "Jun" }));
  await user.click(screen.getByRole("button", { name: /save/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Pick at least one barber.",
  );
  expect(data.saveService).not.toHaveBeenCalled();
  await user.click(screen.getByRole("checkbox", { name: "Rico" }));
  await user.click(screen.getByRole("button", { name: /save/i }));
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(data.saveService).toHaveBeenCalledWith(
    expect.objectContaining({ barberIds: ["rico"] }),
  );
});

it("adds a new service, without an id", async () => {
  const user = userEvent.setup();
  const onSaved = show();
  await user.type(screen.getByLabelText("Name"), "Beard Trim");
  await user.type(screen.getByLabelText(/Description/), "Neat and quick.");
  await user.click(screen.getByRole("button", { name: /save|add/i }));
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
  const saved = vi.mocked(data.saveService).mock.calls[0]?.[0];
  expect(saved).toMatchObject({
    name: "Beard Trim",
    barberIds: ["jun", "rico"],
  });
  expect(saved?.id).toBeUndefined();
});

it("saves an existing service under its own id", async () => {
  const user = userEvent.setup();
  const onSaved = show(fade);
  await user.click(screen.getByRole("button", { name: /save/i }));
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(data.saveService).toHaveBeenCalledWith(
    expect.objectContaining({ id: "fade", price: 300, barberIds: ["jun"] }),
  );
});
