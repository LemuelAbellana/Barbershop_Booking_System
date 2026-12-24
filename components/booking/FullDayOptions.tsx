import { PhoneIcon } from "lucide-react";

import { shop } from "@/config/shop";
import { Button, buttonVariants } from "@/components/ui/button";
import { findFallbacks } from "@/lib/booking/slots";
import { formatDate, formatDateLong, formatTime } from "@/lib/format";
import type { DayAvailability } from "@/lib/types";
import { cn } from "@/lib/utils";
import { forBarber } from "./availability";
import { WaitlistDialog } from "./WaitlistDialog";

interface FullDayOptionsProps {
  serviceId: string;
  canWait: boolean;
  /** "any" or a barber id. */
  barberId: string;
  barberName?: string;
  /** The full or closed day. */
  day: DayAvailability;
  /** The time the client had picked, if any. */
  time?: string;
  /** Days with any barber. */
  anyDays: DayAvailability[];
  onPickDay: (date: string, time?: string) => void;
  onAnyBarber: () => void;
}

/** A day with no times: the same time with any barber, then the next date, then waitlist or call. */
export function FullDayOptions({
  serviceId,
  canWait,
  barberId,
  barberName,
  day,
  time,
  anyDays,
  onPickDay,
  onAnyBarber,
}: FullDayOptionsProps) {
  const ownDays = forBarber(anyDays, barberId);
  const { nextDate } = findFallbacks(ownDays, {
    date: day.date,
    time: time ?? "",
  });
  const anyBarberDay = anyDays.find((d) => d.date === day.date);
  const { sameTime } = findFallbacks(anyDays, {
    date: day.date,
    time: time ?? "",
  });
  const canTryAnyBarber =
    barberId !== "any" &&
    anyBarberDay !== undefined &&
    anyBarberDay.slots.length > 0;
  const who = barberId === "any" ? "" : ` with ${barberName}`;

  return (
    <div className="grid gap-3 rounded-xl border border-input bg-card p-4">
      <p className="font-semibold">
        {day.status === "closed"
          ? `We're closed on ${formatDateLong(day.date)}.`
          : `${formatDateLong(day.date)} is fully booked${who}.`}
      </p>
      <ul className="grid gap-2">
        {canTryAnyBarber ? (
          <li>
            <Button
              variant="outline"
              className="h-11 w-full justify-start border-input px-4"
              onClick={onAnyBarber}
            >
              {sameTime && time
                ? `Same time with any barber: ${formatTime(time)}`
                : "See this day with any barber"}
            </Button>
          </li>
        ) : null}
        {nextDate ? (
          <li>
            <Button
              variant="outline"
              className="h-11 w-full justify-start border-input px-4"
              onClick={() => onPickDay(nextDate)}
            >
              Next available date: {formatDate(nextDate)}
            </Button>
          </li>
        ) : null}
        {day.status === "full" ? (
          <li className="flex flex-wrap items-center gap-2">
            {canWait ? (
              <WaitlistDialog
                // A new day or barber is a new signup, not the last "You're on the waitlist".
                key={`${day.date}-${barberId}`}
                serviceId={serviceId}
                barberId={barberId}
                date={day.date}
              />
            ) : null}
            <a
              href={shop.contact.phoneHref}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 border-input px-4",
              )}
            >
              <PhoneIcon aria-hidden />
              Call {shop.contact.phone}
            </a>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
