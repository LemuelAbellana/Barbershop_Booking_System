import { useCallback } from "react";

import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/format";
import type { NewTimeOff, TimeOffImpact } from "@/lib/types";

export interface Preview {
  input: NewTimeOff;
  impact: TimeOffImpact;
  isLive: boolean;
}

const clients = (n: number, one: string, many: string) =>
  n === 0 ? "" : n === 1 ? `1 client ${one}` : `${n} clients ${many}`;

/** What the day off does to bookings already made, in plain words. */
export function impactText({ moved, toRebook }: TimeOffImpact, isLive = true) {
  const lines = isLive
    ? [
        clients(
          moved,
          "moves to another barber and gets a text.",
          "move to another barber and get a text.",
        ),
        clients(
          toRebook,
          "gets a text to pick a new time.",
          "get a text to pick a new time.",
        ),
      ]
    : [
        clients(moved, "moves to another barber.", "move to another barber."),
        clients(toRebook, "needs a new time.", "need a new time."),
      ];
  return lines.filter(Boolean).join(" ") || "No bookings are affected.";
}

/** The second step of the dialog: what will happen, before anything is saved. */
export function TimeOffConfirm({
  preview: { input, impact, isLive },
  who,
}: {
  preview: Preview;
  who: string | undefined;
}) {
  const focusOnMount = useCallback((el: HTMLElement | null) => el?.focus(), []);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Check before saving</DialogTitle>
        <DialogDescription>
          {who} off{" "}
          {input.from === input.to
            ? formatDate(input.from)
            : `${formatDate(input.from)} to ${formatDate(input.to)}`}
          .
        </DialogDescription>
      </DialogHeader>
      <div
        ref={focusOnMount}
        tabIndex={-1}
        className="grid gap-2 text-base outline-none"
      >
        <p className="font-medium">{impactText(impact, isLive)}</p>
        {impact.toRebook > 0 ? (
          <p className="text-sm text-muted-foreground">
            They stay under Needs you on Today until the booking is moved.
          </p>
        ) : null}
        {!isLive && impact.moved + impact.toRebook > 0 ? (
          <p className="text-sm font-medium">
            Texts aren&apos;t being sent yet, so call these clients.
          </p>
        ) : null}
      </div>
    </>
  );
}
