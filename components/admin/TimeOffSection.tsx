"use client";

import { PlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useLoad } from "@/components/data/useLoad";
import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import { addDays, formatDate } from "@/lib/format";
import type { TimeOff } from "@/lib/types";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { TimeOffDialog } from "./TimeOffDialog";
import { toastError } from "./toastError";
import { useToday } from "./useToday";

/** Days in a row for the same person and reason read as one stretch. */
export function groupTimeOff(rows: TimeOff[]) {
  const sorted = [...rows].sort(
    (a, b) =>
      a.barberId.localeCompare(b.barberId) || a.date.localeCompare(b.date),
  );
  const groups: {
    barberId: string;
    reason: string | undefined;
    from: string;
    to: string;
    ids: number[];
  }[] = [];
  for (const { id, barberId, date, reason } of sorted) {
    const last = groups.at(-1);
    if (
      last?.barberId === barberId &&
      last.reason === reason &&
      addDays(last.to, 1) === date
    ) {
      last.to = date;
      last.ids.push(id);
    } else {
      groups.push({ barberId, reason, from: date, to: date, ids: [id] });
    }
  }
  return groups.sort((a, b) => a.from.localeCompare(b.from));
}

const loadTimeOff = async () => {
  const [timeOff, barbers] = await Promise.all([
    data.listTimeOff(),
    data.getBarbers(),
  ]);
  return { timeOff, barbers };
};

export function TimeOffSection() {
  const { data: loaded, error, reload, retry } = useLoad(loadTimeOff);
  const today = useToday();
  const [isAdding, setIsAdding] = useState(false);
  const [busyId, setBusyId] = useState<number>();
  const heading = useRef<HTMLHeadingElement>(null);

  async function remove(ids: number[]) {
    setBusyId(ids[0]);
    try {
      await Promise.all(ids.map((id) => data.removeTimeOff(id)));
      toast.success("Removed. Bookings already moved stay as they are.");
    } catch (error) {
      toastError(error);
    } finally {
      setBusyId(undefined);
      // The removed row takes its button with it.
      heading.current?.focus();
      reload();
    }
  }

  return (
    <section aria-labelledby="time-off-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          ref={heading}
          tabIndex={-1}
          id="time-off-heading"
          className="text-xl"
        >
          Time off
        </h2>
        <Button
          className="h-11 px-5"
          disabled={!loaded}
          onClick={() => setIsAdding(true)}
        >
          <PlusIcon aria-hidden data-icon="inline-start" />
          Add time off
        </Button>
      </div>
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !loaded ? (
        <ListSkeleton rows={2} />
      ) : loaded.timeOff.length === 0 ? (
        <EmptyNote title="No days off coming up.">
          Add one when a barber is out or the shop closes.
        </EmptyNote>
      ) : (
        <ul className="divide-y border-y">
          {groupTimeOff(loaded.timeOff).map((group) => {
            const who =
              group.barberId === "shop"
                ? "Whole shop"
                : (loaded.barbers.find((b) => b.id === group.barberId)?.name ??
                  "Barber");
            const days =
              group.from === group.to
                ? formatDate(group.from)
                : `${formatDate(group.from)} to ${formatDate(group.to)}`;
            const count = group.ids.length;
            return (
              <li
                key={group.ids[0]}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{who}</p>
                  <p className="text-sm text-muted-foreground">
                    {days}
                    {count > 1 ? ` (${count} days)` : ""}
                    {group.reason ? ` · ${group.reason}` : ""}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="h-11 border-input px-4"
                  disabled={busyId === group.ids[0]}
                  onClick={() => remove(group.ids)}
                >
                  {count > 1 ? `Remove ${count} days` : "Remove day off"}
                  <span className="sr-only">
                    , {who}, {days}
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <TimeOffDialog
        open={isAdding}
        barbers={loaded?.barbers ?? []}
        today={today}
        onClose={() => setIsAdding(false)}
        onSaved={reload}
      />
    </section>
  );
}
