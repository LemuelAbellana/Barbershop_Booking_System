import { shop } from "@/config/shop";
import {
  formatDateLong,
  formatDuration,
  formatPrice,
  formatTime,
} from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Row } from "./BookingSummary";

const STATUS_LABEL: Record<Booking["status"], string> = {
  confirmed: "Confirmed",
  arrived: "Arrived",
  done: "Done",
  "no-show": "No-show",
  cancelled: "Cancelled",
};

/** A booking in shop time, with its price. Used on the confirmation and manage pages. */
export function BookingDetails({
  booking,
  serviceName,
  barberName,
}: {
  booking: Booking;
  serviceName: string;
  barberName: string;
}) {
  return (
    <dl className="rounded-xl border border-input bg-card px-4 py-2 text-sm">
      <Row label="Service">{serviceName}</Row>
      <Row label="Barber">{barberName}</Row>
      <Row label="Date">{formatDateLong(booking.date)}</Row>
      <Row label="Time">{formatTime(booking.time)} (Manila time)</Row>
      <Row label="Duration">{formatDuration(booking.durationMin)}</Row>
      <Row label="Price">
        <span className="text-base font-semibold">
          {formatPrice(booking.price)}
        </span>
      </Row>
      <Row label="Payment">
        {shop.features.deposits ? "Deposit required" : "Pay at the shop"}
      </Row>
      <Row label="Status">{STATUS_LABEL[booking.status]}</Row>
    </dl>
  );
}
