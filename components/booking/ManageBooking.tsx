"use client";

import { MapPinIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { formatDate, formatDateLong, formatTime } from "@/lib/format";
import type { Barber, Booking, Service } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BookingDetails, BookingWhen } from "./BookingDetails";
import { closedNote } from "./booking-status";
import { CancelDialog } from "./CancelDialog";
import { RescheduleBooking } from "./RescheduleBooking";
import { ListSkeleton, StateMessage } from "./StateMessage";
import { barberNameOf, useBookingView } from "./useBookingView";

const linkButton = cn(
  buttonVariants({ variant: "outline" }),
  "h-11 border-input px-4",
);

export function ManageBooking({ id }: { id: string }) {
  const view = useBookingView(id);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 pb-44 lg:pb-12">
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
            <>
              <Link href="/book" className={cn(buttonVariants(), "h-11 px-4")}>
                Book a haircut
              </Link>
              <a href={shop.contact.phoneHref} className={linkButton}>
                Call {shop.contact.phone}
              </a>
            </>
          }
        >
          Open the full link from our text. If it still doesn&apos;t work, call
          us.
        </StateMessage>
      ) : (
        <Manage
          loaded={view.data.booking}
          service={view.data.service}
          barbers={view.data.barbers}
        />
      )}
    </div>
  );
}

interface ManageProps {
  loaded: Booking;
  service: Service | undefined;
  barbers: Barber[];
}

function Manage({ loaded, service, barbers }: ManageProps) {
  const serviceName = service?.name ?? "Haircut";
  const [updated, setUpdated] = useState<Booking>();
  const [notice, setNotice] = useState<string>();
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [now] = useState(() => new Date());
  const booking = updated ?? loaded;
  const barberName = barberNameOf({ booking, barbers });
  const closed = closedNote(booking, now);
  const needsNewTime = !closed && booking.needsNewTime;
  const heading = useRef<HTMLHeadingElement>(null);

  // Also after cancelling: the button that had focus is gone.
  useEffect(() => {
    if (!isRescheduling) heading.current?.focus();
  }, [isRescheduling, booking.status]);

  if (isRescheduling && service)
    return (
      <RescheduleBooking
        booking={booking}
        service={service}
        barber={barbers.find((b) => b.id === booking.barberId)}
        barberName={barberName}
        onDone={(moved) => {
          setUpdated(moved);
          setNotice(
            `Moved to ${formatDateLong(moved.date)} at ${formatTime(moved.time)}.`,
          );
          setIsRescheduling(false);
        }}
        onKeep={() => setIsRescheduling(false)}
      />
    );

  return (
    <div className="grid gap-6">
      <h1
        ref={heading}
        tabIndex={-1}
        className="text-3xl outline-none sm:text-4xl"
      >
        Your booking
      </h1>
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-foreground p-4 font-medium"
        >
          {notice}
        </p>
      ) : null}
      {closed ? (
        <div role="status" className="rounded-xl border border-foreground p-4">
          <p className="font-semibold">{closed.title}.</p>
          <p>{closed.text}</p>
        </div>
      ) : null}

      {needsNewTime ? (
        <div
          role="status"
          className="rounded-xl border-2 border-foreground p-4"
        >
          <p className="font-semibold">
            Sorry, we can&apos;t take you on {formatDate(booking.date)}.
          </p>
          <p>Pick a new time below, or cancel the booking.</p>
        </div>
      ) : null}

      <div className="grid gap-1">
        <BookingWhen
          booking={booking}
          className={cn(
            (booking.status === "cancelled" || needsNewTime) && "line-through",
          )}
        />
        <p className="text-lg">
          {serviceName} with {barberName}
        </p>
      </div>

      {/* Above the details, so someone arriving from a text sees them without scrolling. */}
      {closed ? (
        <Link
          href={`/book?service=${booking.serviceId}&barber=${booking.barberId}`}
          className={cn(buttonVariants(), "h-12 text-base")}
        >
          Book again
        </Link>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            className="h-12 text-base"
            disabled={!service}
            onClick={() => {
              setNotice(undefined);
              setIsRescheduling(true);
            }}
          >
            {needsNewTime ? "Pick a new time" : "Reschedule booking"}
          </Button>
          <CancelDialog
            booking={booking}
            onCancelled={(cancelled) => {
              setUpdated(cancelled);
              setNotice(undefined);
            }}
          />
        </div>
      )}

      <BookingDetails
        booking={booking}
        serviceName={serviceName}
        barberName={barberName}
      />

      <section
        aria-labelledby="contact-heading"
        className="grid gap-2 border-t pt-6"
      >
        <h2 id="contact-heading" className="text-lg">
          {shop.name}
        </h2>
        <p className="text-sm text-muted-foreground">{shop.contact.address}</p>
        <div className="flex flex-wrap gap-2">
          <a href={shop.contact.phoneHref} className={linkButton}>
            <PhoneIcon aria-hidden />
            Call {shop.contact.phone}
          </a>
          <a
            href={shop.contact.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkButton}
          >
            <MapPinIcon aria-hidden />
            Get directions
          </a>
        </div>
      </section>
    </div>
  );
}
