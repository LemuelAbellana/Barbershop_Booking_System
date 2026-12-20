"use client";

import { MapPinIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { BookingError, data } from "@/lib/data";
import { formatDateLong, formatTime } from "@/lib/format";
import type { Barber, Booking } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BookingDetails } from "./BookingDetails";
import { NextButton, SummaryBar } from "./BookingSummary";
import { CancelDialog } from "./CancelDialog";
import { DateTimeStep } from "./DateTimeStep";
import { ListSkeleton, StateMessage } from "./StateMessage";
import { useAvailability } from "./useAvailability";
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
          Check the link from your confirmation. Bookings are saved on the
          device you booked with.
        </StateMessage>
      ) : (
        <Manage
          loaded={view.data.booking}
          serviceId={view.data.service?.id}
          serviceName={view.data.service?.name ?? "Haircut"}
          barbers={view.data.barbers}
        />
      )}
    </div>
  );
}

interface ManageProps {
  loaded: Booking;
  serviceId: string | undefined;
  serviceName: string;
  barbers: Barber[];
}

function Manage({ loaded, serviceId, serviceName, barbers }: ManageProps) {
  const [updated, setUpdated] = useState<Booking>();
  const [notice, setNotice] = useState<string>();
  const [isRescheduling, setIsRescheduling] = useState(false);
  const booking = updated ?? loaded;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!isRescheduling) heading.current?.focus();
  }, [isRescheduling]);
  const isActive = booking.status === "confirmed";

  if (isRescheduling && serviceId)
    return (
      <Reschedule
        booking={booking}
        serviceId={serviceId}
        barberName={barberNameOf({ booking, barbers })}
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
      {booking.status === "cancelled" ? (
        <p
          role="status"
          className="rounded-xl border border-foreground p-4 font-medium"
        >
          This booking is cancelled.
        </p>
      ) : null}

      <BookingDetails
        booking={booking}
        serviceName={serviceName}
        barberName={barberNameOf({ booking, barbers })}
      />

      {isActive ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            className="h-12 text-base"
            disabled={!serviceId}
            onClick={() => {
              setNotice(undefined);
              setIsRescheduling(true);
            }}
          >
            Reschedule booking
          </Button>
          <CancelDialog
            booking={booking}
            onCancelled={(cancelled) => {
              setUpdated(cancelled);
              setNotice(undefined);
            }}
          />
        </div>
      ) : (
        <Link href="/book" className={cn(buttonVariants(), "h-12 text-base")}>
          Book a haircut
        </Link>
      )}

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

interface RescheduleProps {
  booking: Booking;
  serviceId: string;
  barberName: string;
  onDone: (moved: Booking) => void;
  onKeep: () => void;
}

function Reschedule({
  booking,
  serviceId,
  barberName,
  onDone,
  onKeep,
}: RescheduleProps) {
  const availability = useAvailability(serviceId, booking.id);
  const [barberId, setBarberId] = useState(booking.barberId);
  const [pick, setPick] = useState<{ date: string; time?: string }>();
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const save = async (choice: { date: string; time: string }) => {
    setIsSaving(true);
    setProblem(undefined);
    try {
      onDone(await data.rescheduleBooking(booking.id, { barberId, ...choice }));
    } catch (error) {
      setProblem(
        error instanceof BookingError || error instanceof Error
          ? error.message
          : "We couldn't move your booking. Try again.",
      );
      setIsSaving(false);
    }
  };

  const chosen = pick?.time ? { date: pick.date, time: pick.time } : undefined;
  const action = {
    label: isSaving ? "Moving booking…" : "Confirm new time",
    isDisabled: !chosen || isSaving,
    onNext: () => chosen && save(chosen),
  };
  const line = chosen
    ? `Move to ${formatDateLong(chosen.date)}, ${formatTime(chosen.time)}`
    : "Pick a new time.";

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl">Pick a new time</h1>
      <DateTimeStep
        availability={availability}
        serviceId={serviceId}
        barberId={barberId}
        barberName={barberName}
        date={pick?.date}
        time={pick?.time}
        onSelect={(next, options) => {
          setPick(next);
          if (options?.advance && next.time)
            void save({ date: next.date, time: next.time });
        }}
        onAnyBarber={() => setBarberId("any")}
      />
      {problem ? (
        <p role="alert" className="font-medium">
          {problem}
        </p>
      ) : null}
      <div className="hidden gap-2 lg:grid">
        <NextButton {...action} />
      </div>
      <Button
        variant="outline"
        className="h-11 border-input px-4"
        onClick={onKeep}
      >
        Keep my current time
      </Button>
      <SummaryBar line={line} action={action} />
    </div>
  );
}
