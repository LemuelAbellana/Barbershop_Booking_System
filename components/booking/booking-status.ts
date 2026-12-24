import { shop } from "@/config/shop";
import { shopInstant } from "@/lib/format";
import type { Booking } from "@/lib/types";

/** "1 hour", "2 hours". */
export const hourCount = (hours: number) =>
  `${hours} ${hours === 1 ? "hour" : "hours"}`;

/** Why a booking can no longer be moved or cancelled, or null while it still can. */
export function closedNote(
  booking: Pick<Booking, "status" | "date" | "time">,
  now: Date,
): { title: string; text: string } | null {
  const call = `call us on ${shop.contact.phone}`;
  switch (booking.status) {
    case "cancelled":
      return {
        title: "This booking is cancelled",
        text: "Book again whenever it suits you.",
      };
    case "arrived":
      return {
        title: "You're checked in",
        text: "There's nothing to change now.",
      };
    case "done":
      return { title: "This visit is done", text: "Thanks for coming in." };
    case "no-show":
      return {
        title: "Marked as a no-show",
        text: `If that's wrong, ${call}.`,
      };
    case "confirmed":
      return shopInstant(booking.date, booking.time) > now
        ? null
        : {
            title: "This time has passed",
            text: `If you still need a cut today, ${call}.`,
          };
  }
}
