"use client";

import { ClockAlertIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import type { Booking, BookingStatus } from "@/lib/types";
import { messageOf, toastError } from "./toastError";
import { undoOptions, undoToast } from "./undoToast";

const SHOWN = 5;
/** From this many, one tap for the lot beats one tap each. */
const BULK_FROM = 3;

interface UnmarkedListProps {
  bookings: Booking[];
  /** "Today, 10:00 AM with Mark" */
  describe: (booking: Booking) => string;
  /** Called after anything is saved, so the page loads again. */
  onSaved: () => void;
}

/** Past bookings nobody marked. A short list, with one button for when everyone simply came. */
export function UnmarkedList({
  bookings,
  describe,
  onSaved,
}: UnmarkedListProps) {
  const [busyId, setBusyId] = useState<string>();
  const [progress, setProgress] = useState<string>();
  const [showAll, setShowAll] = useState(false);
  const isBusy = busyId !== undefined || progress !== undefined;
  const isBulk = bookings.length >= BULK_FROM || progress !== undefined;
  const shown = showAll ? bookings : bookings.slice(0, SHOWN);

  async function undo(ids: string[]) {
    try {
      for (const id of ids) await data.updateBookingStatus(id, "confirmed");
    } catch (error) {
      toastError(error);
    } finally {
      onSaved();
    }
  }

  // A third no-show blocks the client, so every mark can be taken back.
  const undoable = (ids: string[]) =>
    ids.length > 0 ? undoOptions(() => void undo(ids)) : undefined;

  async function mark(booking: Booking, status: BookingStatus, word: string) {
    setBusyId(booking.id);
    try {
      await data.updateBookingStatus(booking.id, status);
      undoToast(
        booking.id,
        `${booking.customerName} marked ${word}.`,
        () => void undo([booking.id]),
      );
      onSaved();
    } catch (error) {
      toastError(error);
    } finally {
      setBusyId(undefined);
    }
  }

  async function markAll() {
    const todo = [...bookings];
    const done: string[] = [];
    let failure: string | undefined;
    for (const { id } of todo) {
      setProgress(`Marking ${done.length + 1} of ${todo.length}...`);
      try {
        await data.updateBookingStatus(id, "done");
        done.push(id);
      } catch (error) {
        failure = messageOf(error);
        break;
      }
    }
    setProgress(undefined);
    if (failure)
      toast.error(
        `${done.length} marked done, ${todo.length - done.length} left. ${failure}`,
        undoable(done),
      );
    else toast.success(`${done.length} marked done.`, undoable(done));
    onSaved();
  }

  const first = bookings[0];
  return (
    <li>
      <div className="flex gap-3 p-4">
        <ClockAlertIcon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {bookings.length === 1 && first
              ? `Did ${first.customerName} come?`
              : `Did these ${bookings.length} come?`}
          </p>
          <p className="text-sm text-muted-foreground">
            Their time has passed and nobody marked it.
          </p>
          {isBulk ? (
            <Button
              className="mt-3 h-11 w-full px-4 whitespace-normal sm:w-auto"
              disabled={isBusy}
              onClick={markAll}
            >
              {progress ?? `Everyone came: mark all ${bookings.length} done`}
            </Button>
          ) : null}
        </div>
      </div>
      <ul className="divide-y border-t">
        {shown.map((booking) => (
          <li
            key={booking.id}
            className="flex items-center gap-2 py-2 pr-4 pl-4 sm:pl-12"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">{booking.customerName}</p>
              <p className="text-sm text-muted-foreground">
                {describe(booking)}
              </p>
            </div>
            <Button
              variant={isBulk ? "outline" : "default"}
              className="h-11 min-w-14 border-input px-3"
              disabled={isBusy}
              onClick={() => mark(booking, "done", "done")}
            >
              Done
              <span className="sr-only">, {booking.customerName}</span>
            </Button>
            <Button
              variant="outline"
              className="h-11 border-input px-3"
              disabled={isBusy}
              onClick={() => mark(booking, "no-show", "no-show")}
            >
              No-show
              <span className="sr-only">, {booking.customerName}</span>
            </Button>
          </li>
        ))}
      </ul>
      {bookings.length > SHOWN ? (
        <Button
          variant="ghost"
          className="h-11 w-full rounded-t-none border-t-border"
          aria-expanded={showAll}
          onClick={() => setShowAll((all) => !all)}
        >
          {showAll ? "Show fewer" : `Show all ${bookings.length}`}
        </Button>
      ) : null}
    </li>
  );
}
