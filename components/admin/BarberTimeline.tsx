"use client";

import { Fragment, useState } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatTime, minutesOf } from "@/lib/format";
import type { Barber, Booking, Service } from "@/lib/types";
import { AppointmentDetail } from "./AppointmentDetail";
import { EmptyNote } from "./EmptyNote";
import { TimelineBooking } from "./TimelineBooking";
import { useMediaQuery } from "./useMediaQuery";

interface BarberTimelineProps {
  barbers: Barber[];
  /** Today's bookings, earliest first. */
  bookings: Booking[];
  services: Service[];
  /** Ids of the barbers not working today. */
  offToday: string[];
  /** Shop time, "HH:mm". */
  now: string;
  /** Bookings listed under Needs you: they are fixed there, not here. */
  stuck: Set<string>;
  onUpdated: () => void;
}

export function BarberTimeline({
  barbers,
  bookings,
  services,
  offToday,
  now,
  stuck,
  onUpdated,
}: BarberTimelineProps) {
  const isWide = useMediaQuery("(min-width: 1024px)");
  // Picked once: a refresh must not move the owner to another tab.
  const [tab, setTab] = useState(
    () => (barbers.find((b) => !offToday.includes(b.id)) ?? barbers[0])?.id,
  );

  // Kept as opened, so a refresh that drops the booking does not shut the drawer.
  const [opened, setOpened] = useState<Booking>();

  /** In the chair, or starting within 15 minutes. */
  const isDue = (b: Booking) =>
    !stuck.has(b.id) &&
    (b.status === "arrived" ||
      (b.status === "confirmed" && minutesOf(b.time) <= minutesOf(now) + 15));

  const dayOf = (barber: Barber) =>
    bookings.filter((b) => b.barberId === barber.id);

  const list = (barber: Barber) => {
    const day = dayOf(barber);
    const isOff = offToday.includes(barber.id);
    // Where the "now" line goes: before the first booking still to come.
    const later = day.findIndex((b) => b.time > now);
    const nowAt = later === -1 ? day.length : later;
    const nowLine = (
      <li className="flex items-center gap-2 py-2 text-xs font-semibold tabular-nums">
        Now {formatTime(now)}
        <span aria-hidden className="h-0.5 flex-1 bg-foreground" />
      </li>
    );
    return (
      <div className="grid gap-3">
        {isOff ? <EmptyNote title={`${barber.name} is off today.`} /> : null}
        {day.length > 0 ? (
          <ul className="grid">
            {day.map((booking, index) => (
              <Fragment key={booking.id}>
                {index === nowAt ? nowLine : null}
                <TimelineBooking
                  booking={booking}
                  service={services.find((s) => s.id === booking.serviceId)}
                  isDue={isDue(booking)}
                  onOpen={() => setOpened(booking)}
                  onUpdated={onUpdated}
                />
              </Fragment>
            ))}
            {nowAt === day.length ? nowLine : null}
          </ul>
        ) : isOff ? null : (
          <EmptyNote title="No bookings yet.">
            Walk-ins can take this chair.
          </EmptyNote>
        )}
      </div>
    );
  };

  return (
    <section aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="mb-3 text-xl">
        Timeline
      </h2>
      {isWide ? (
        <div className="grid grid-cols-4 items-start gap-4">
          {barbers.map((barber) => (
            <div key={barber.id} className="grid gap-3">
              <h3 className="text-base">
                {barber.name}
                <span className="ml-2 text-sm font-normal text-muted-foreground normal-case not-italic">
                  {dayOf(barber).length} booked
                </span>
              </h3>
              {list(barber)}
            </div>
          ))}
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-14! w-full">
            {barbers.map((barber) => (
              <TabsTrigger key={barber.id} value={barber.id}>
                {barber.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {barbers.map((barber) => (
            <TabsContent key={barber.id} value={barber.id} className="pt-3">
              {list(barber)}
            </TabsContent>
          ))}
        </Tabs>
      )}
      <AppointmentDetail
        booking={opened && (bookings.find((b) => b.id === opened.id) ?? opened)}
        barbers={barbers}
        services={services}
        onClose={() => setOpened(undefined)}
        onUpdated={onUpdated}
      />
    </section>
  );
}
