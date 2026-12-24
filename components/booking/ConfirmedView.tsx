"use client";

import {
  CalendarPlusIcon,
  CheckIcon,
  DownloadIcon,
  MapPinIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { useCheckDraw } from "@/lib/motion/useCheckDraw";
import { addDays, formatPhone, toShopDate } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BookingDetails, BookingWhen } from "./BookingDetails";
import { closedNote, hourCount } from "./booking-status";
import { calendarEvent, googleCalendarUrl, icsFile } from "./calendar-links";
import { saveDetails } from "./saved-details";
import { useCancellationHours } from "./useCancellationHours";
import { ListSkeleton, StateMessage } from "./StateMessage";
import { barberNameOf, useBookingView } from "./useBookingView";

const outline = cn(
  buttonVariants({ variant: "outline" }),
  "h-12 w-full border-input text-base",
);

export function ConfirmedView() {
  const id = useSearchParams().get("id") ?? undefined;
  const view = useBookingView(id);
  const heading = useRef<HTMLHeadingElement>(null);
  const isReady = Boolean(view.data);

  useEffect(() => {
    if (isReady) heading.current?.focus();
  }, [isReady]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      {view.error ? (
        <StateMessage
          title="We couldn't load your booking"
          action={
            <Button className="h-11 px-4" onClick={view.retry}>
              Try again
            </Button>
          }
        >
          {view.error}
        </StateMessage>
      ) : view.data === undefined ? (
        <ListSkeleton rows={5} />
      ) : view.data === null ? (
        <StateMessage
          title="We can't find that booking"
          action={
            <Link href="/book" className={cn(buttonVariants(), "h-11 px-4")}>
              Book a haircut
            </Link>
          }
        >
          The link may be missing part of the booking code. If you just booked,
          call us on {shop.contact.phone}.
        </StateMessage>
      ) : (
        <Confirmed
          booking={view.data.booking}
          serviceName={view.data.service?.name ?? "Haircut"}
          barberName={barberNameOf(view.data)}
          heading={heading}
        />
      )}
    </div>
  );
}

function Confirmed({
  booking,
  serviceName,
  barberName,
  heading,
}: {
  booking: Booking;
  serviceName: string;
  barberName: string;
  heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [isSaved, setIsSaved] = useState(false);
  const check = useRef<HTMLDivElement>(null);
  useCheckDraw(check);
  const event = calendarEvent(booking, serviceName, barberName);
  const firstName = booking.customerName.split(" ")[0];
  const cancellationHours = useCancellationHours();
  const [now] = useState(() => new Date());
  // Revisiting the page later must not say "You're booked" for a visit that is over.
  const closed = closedNote(booking, now);

  const downloadIcs = () => {
    const url = URL.createObjectURL(
      new Blob([icsFile(event, booking.id)], { type: "text/calendar" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "daily-grind-booking.ics";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        {closed ? null : (
          <div
            ref={check}
            data-animate="booking-check"
            className="grid size-20 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <CheckIcon aria-hidden className="size-10" strokeWidth={3} />
          </div>
        )}
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-3xl outline-none sm:text-4xl"
        >
          {closed ? closed.title : `You're booked, ${firstName}`}
        </h1>
        {closed ? (
          <p>{closed.text}</p>
        ) : (
          <>
            <BookingWhen booking={booking} className="text-2xl" />
            <p className="text-lg">
              A text with a link to change or cancel is on its way to{" "}
              <span className="font-semibold whitespace-nowrap">
                {formatPhone(booking.phone)}
              </span>
              .
            </p>
          </>
        )}
      </div>

      <BookingDetails
        booking={booking}
        serviceName={serviceName}
        barberName={barberName}
      />

      {closed ? (
        <Link href="/book" className={cn(buttonVariants(), "h-12 text-base")}>
          Book again
        </Link>
      ) : (
        <>
          <div className="grid gap-2">
            <a
              href={googleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants(), "h-12 w-full text-base")}
            >
              <CalendarPlusIcon aria-hidden />
              Add to Google Calendar
            </a>
            <Button variant="outline" className={outline} onClick={downloadIcs}>
              <DownloadIcon aria-hidden />
              Download calendar file (.ics)
            </Button>
            <a
              href={shop.contact.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={outline}
            >
              <MapPinIcon aria-hidden />
              Get directions
            </a>
            <Link href={`/booking/${booking.id}`} className={outline}>
              Manage booking
            </Link>
          </div>

          <p className="text-sm text-muted-foreground">
            {/* A booking for today or tomorrow has no "day before" left. */}
            {booking.date > addDays(toShopDate(now), 1)
              ? "We'll text you a reminder the day before. "
              : null}
            Free cancellation up to {hourCount(cancellationHours)} before.
          </p>

          <div className="border-t pt-6">
            {isSaved ? (
              <p role="status" className="font-medium">
                Saved on this device. Your name and number will fill in next
                time.
              </p>
            ) : (
              <Button
                variant="outline"
                className="h-11 border-input px-4"
                onClick={() => {
                  saveDetails({
                    fullName: booking.customerName,
                    phone: booking.phone,
                    email: booking.email,
                  });
                  setIsSaved(true);
                }}
              >
                Save my details for next time
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
