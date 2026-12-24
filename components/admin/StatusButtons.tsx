"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import type { Booking, BookingStatus } from "@/lib/types";
import { StatusLabel } from "./StatusLabel";
import { dropUndo, undoToast } from "./undoToast";

const ACTIONS = [
  { status: "arrived", label: "Arrived" },
  { status: "done", label: "Done" },
  { status: "no-show", label: "No-show" },
] as const satisfies readonly { status: BookingStatus; label: string }[];

interface StatusButtonsProps {
  booking: Pick<Booking, "id" | "status" | "customerName">;
  /** Called after the status is saved, so the page can refresh its totals. */
  onUpdated?: () => void;
}

/** Shows the status and lets staff set it. Pressing the active button again undoes it. */
export function StatusButtons({ booking, onUpdated }: StatusButtonsProps) {
  const [status, setStatus] = useState(booking.status);
  // The last status the parent passed in, to tell a parent reload from our own change.
  const [seenStatus, setSeenStatus] = useState(booking.status);
  const [isPending, setIsPending] = useState(false);

  // Follow the parent when it reloads (the same booking can show in two places).
  if (booking.status !== seenStatus) {
    setSeenStatus(booking.status);
    setStatus(booking.status);
  }

  async function change(next: BookingStatus, isUndo = false) {
    if (isPending) return;
    setIsPending(true);
    try {
      const updated = await data.updateBookingStatus(booking.id, next);
      setStatus(updated.status);
      onUpdated?.();
      const label = ACTIONS.find((a) => a.status === next)?.label;
      if (label && !isUndo)
        undoToast(
          booking.id,
          `${booking.customerName}: ${label}`,
          () => void change(status, true),
        );
      else dropUndo(booking.id);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't update the booking. Try again.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      <div role="status" aria-label={`Status of ${booking.customerName}`}>
        <StatusLabel status={status} />
      </div>
      {status === "cancelled" ? null : (
        <div
          role="group"
          aria-label={`Set status for ${booking.customerName}`}
          aria-busy={isPending}
          className="flex flex-wrap gap-2"
        >
          {ACTIONS.map((action) => {
            const isActive = status === action.status;
            return (
              <Button
                key={action.status}
                variant={isActive ? "default" : "outline"}
                aria-pressed={isActive}
                className="h-11 min-w-16 flex-1 border-input px-2"
                onClick={() => change(isActive ? "confirmed" : action.status)}
              >
                {action.label}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}
