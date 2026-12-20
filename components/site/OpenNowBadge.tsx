"use client";

import { useSyncExternalStore } from "react";

import { shop } from "@/config/shop";
import { openStatus } from "@/lib/booking/slots";
import {
  addDays,
  formatTime,
  formatWeekdayShort,
  toShopDate,
} from "@/lib/format";
import { cn } from "@/lib/utils";

function statusText(): string {
  const now = new Date();
  const status = openStatus(shop.hours, now);
  if (status.isOpen) return `Open now · closes ${formatTime(status.closesAt)}`;
  const today = toShopDate(now);
  const day =
    status.opensOn === today
      ? "today"
      : status.opensOn === addDays(today, 1)
        ? "tomorrow"
        : formatWeekdayShort(status.opensOn);
  return `Closed · opens ${day} ${formatTime(status.opensAt)}`;
}

// Re-check every minute so the badge flips at opening and closing time.
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
};

export function OpenNowBadge({ className }: { className?: string }) {
  // Empty on the server: the page is built ahead of time, so "now" is only known in the browser.
  const text = useSyncExternalStore(subscribe, statusText, () => "");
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
