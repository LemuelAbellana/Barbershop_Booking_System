import { ChevronRightIcon } from "lucide-react";

import { formatTime } from "@/lib/format";
import type { Booking, Service } from "@/lib/types";
import { timeRange } from "./bookingText";
import { StatusButtons } from "./StatusButtons";
import { StatusLabel } from "./StatusLabel";

/** Happening now: a card with the status buttons. Otherwise a short row that opens the details. */
export function TimelineBooking({
  booking,
  service,
  isDue,
  onOpen,
  onUpdated,
}: {
  booking: Booking;
  service: Service | undefined;
  isDue: boolean;
  onOpen: () => void;
  onUpdated: () => void;
}) {
  if (isDue) {
    return (
      <li className="my-2 grid gap-3 rounded-xl border-2 border-foreground p-3">
        <div>
          <p className="text-sm font-semibold tabular-nums">
            {timeRange(booking)}
          </p>
          <p className="font-medium">{booking.customerName}</p>
          <p className="text-sm text-muted-foreground">{service?.name}</p>
        </div>
        <StatusButtons booking={booking} onUpdated={onUpdated} />
      </li>
    );
  }
  return (
    <li className="border-b">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 text-left transition-colors hover:bg-muted"
      >
        <span className="w-20 shrink-0 self-start pt-0.5 text-sm font-semibold whitespace-nowrap tabular-nums">
          {formatTime(booking.time)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{booking.customerName}</span>
          <span className="block text-sm text-muted-foreground">
            {service?.name}
          </span>
        </span>
        {booking.status === "confirmed" ? (
          <ChevronRightIcon aria-hidden className="size-4 shrink-0" />
        ) : (
          <StatusLabel status={booking.status} />
        )}
      </button>
    </li>
  );
}
