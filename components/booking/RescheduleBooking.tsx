"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { BookingError, data } from "@/lib/data";
import { formatDateLong, formatTime } from "@/lib/format";
import type { Barber, Booking, Service } from "@/lib/types";
import { NextButton, SummaryBar } from "./BookingSummary";
import { DateTimeStep } from "./DateTimeStep";
import { useAvailability } from "./useAvailability";

interface RescheduleBookingProps {
  booking: Booking;
  service: Service;
  barber: Barber | undefined;
  barberName: string;
  onDone: (moved: Booking) => void;
  onKeep: () => void;
}

export function RescheduleBooking({
  booking,
  service,
  barber,
  barberName,
  onDone,
  onKeep,
}: RescheduleBookingProps) {
  const { serviceId } = booking;
  const availability = useAvailability(serviceId, booking.id);
  const canKeepBarber =
    !booking.needsNewTime && barber?.serviceIds.includes(serviceId);
  // When their barber is off or stopped doing this, start with everyone who can take them.
  const [barberId, setBarberId] = useState(
    canKeepBarber ? booking.barberId : "any",
  );
  // Starts on the booked day, so a barber who is now off shows "any barber" right there.
  const [pick, setPick] = useState<{ date: string; time?: string }>({
    date: booking.date,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);

  // The time they already have is not a "new time", so it is not offered with the same barber.
  const otherTimes =
    barberId === booking.barberId
      ? availability.data?.map((day) =>
          day.date === booking.date
            ? {
                ...day,
                slots: day.slots.filter((s) => s.time !== booking.time),
              }
            : day,
        )
      : availability.data;

  const save = async (choice: { date: string; time: string }) => {
    setIsSaving(true);
    setProblem(undefined);
    try {
      onDone(await data.rescheduleBooking(booking.id, { barberId, ...choice }));
    } catch (error) {
      setProblem(
        error instanceof Error
          ? error.message
          : "We couldn't move your booking. Try again.",
      );
      setIsSaving(false);
      // The taken time drops off the list; the rest stays on screen.
      if (error instanceof BookingError && error.code === "slot-taken") {
        setPick({ date: choice.date });
        availability.reload();
      }
    }
  };

  const chosen = pick.time ? { date: pick.date, time: pick.time } : undefined;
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
      <h1 ref={heading} tabIndex={-1} className="text-3xl outline-none">
        Pick a new time
      </h1>
      <DateTimeStep
        availability={{ ...availability, data: otherTimes }}
        serviceId={serviceId}
        canWait={!service.isDeleted}
        barberId={barberId}
        barberName={barberName}
        date={pick.date}
        time={pick.time}
        // "Next available" only selects here: moving a booking always takes the confirm button.
        onSelect={setPick}
        onAnyBarber={() => setBarberId("any")}
      />
      {problem ? (
        <p
          role="alert"
          className="rounded-xl border border-foreground p-4 font-medium"
        >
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
        {booking.needsNewTime ? "Back to my booking" : "Keep my current time"}
      </Button>
      <SummaryBar line={line} action={action} />
    </div>
  );
}
