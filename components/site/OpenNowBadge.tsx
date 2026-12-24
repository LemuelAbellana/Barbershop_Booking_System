"use client";

import { useSyncExternalStore } from "react";

import { openStatus } from "@/lib/booking/slots";
import {
  addDays,
  formatDate,
  formatTime,
  formatWeekdayShort,
  shopInstant,
  toShopDate,
} from "@/lib/format";
import type { DayHours } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface Opening {
  /** The owner's weekly hours. */
  hours: DayHours[];
  /** Dates the shop is shut, like a holiday the owner took off. */
  closedDates: string[];
}

export function openText({ hours, closedDates }: Opening, now: Date): string {
  if (hours.every((h) => "closed" in h)) return "Closed";
  let at = now;
  let status = openStatus(hours, at);
  // A day off: look again from the end of that day.
  for (;;) {
    const date = status.isOpen ? toShopDate(at) : status.opensOn;
    if (!closedDates.includes(date)) break;
    at = shopInstant(date, "23:59");
    status = openStatus(hours, at);
  }
  if (status.isOpen) return `Open now · closes ${formatTime(status.closesAt)}`;
  const today = toShopDate(now);
  const { opensOn, opensAt } = status;
  const day =
    opensOn === today
      ? "today"
      : opensOn === addDays(today, 1)
        ? "tomorrow"
        : opensOn < addDays(today, 7)
          ? formatWeekdayShort(opensOn)
          : formatDate(opensOn);
  return `Closed · opens ${day} ${formatTime(opensAt)}`;
}

// Re-check every minute so the badge flips at opening and closing time.
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
};

/** Empty on the server: the page is built ahead of time, so "now" is only known in the browser. */
export const useOpenText = (opening: Opening) =>
  useSyncExternalStore(
    subscribe,
    () => openText(opening, new Date()),
    () => "",
  );

export function OpenNowBadge({
  className,
  ...opening
}: Opening & { className?: string }) {
  const text = useOpenText(opening);
  const isOpen = text.startsWith("Open");

  return (
    <p
      className={cn(
        "inline-flex min-h-8 items-center gap-2 rounded-full border border-input px-3 text-sm font-medium",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-2.5 rounded-full border-2 border-current",
          isOpen && "bg-current",
        )}
      />
      {/* Reserves the width so the badge does not jump when the text arrives. */}
      <span className="min-w-[13ch]">{text}</span>
    </p>
  );
}
