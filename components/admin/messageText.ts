import { formatDate, formatTime, toShopDate, toShopTime } from "@/lib/format";
import type { MessageKind } from "@/lib/types";

export const MESSAGE_KINDS: Record<MessageKind, string> = {
  confirmation: "Booking confirmation",
  moved: "Booking moved",
  cancelled: "Booking cancelled",
  reminder: "Reminder for tomorrow",
  waitlist: "A time opened up",
  "barber-changed": "Another barber takes it",
  "pick-new-time": "Pick a new time",
  "queue-next": "You're next",
};

/** An ISO moment as the shop's day and time. */
export function formatSentAt(iso: string) {
  const at = new Date(iso);
  return `${formatDate(toShopDate(at))}, ${formatTime(toShopTime(at))}`;
}
