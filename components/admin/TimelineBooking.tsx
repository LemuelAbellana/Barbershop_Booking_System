import type { Booking, Service } from "@/lib/types";
import { timeRange } from "./bookingText";
import { StatusButtons } from "./StatusButtons";

export function TimelineBooking({
  booking,
  service,
  onUpdated,
}: {
  booking: Booking;
  service: Service | undefined;
  onUpdated: () => void;
}) {
  return (
    <li className="grid gap-3 rounded-xl border border-input p-3">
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
