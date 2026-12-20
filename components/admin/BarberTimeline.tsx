"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Barber, Booking, Service } from "@/lib/types";
import { EmptyNote } from "./EmptyNote";
import { TimelineBooking } from "./TimelineBooking";
import { useMediaQuery } from "./useMediaQuery";

interface BarberTimelineProps {
  barbers: Barber[];
  bookings: Booking[];
  services: Service[];
  weekday: number;
  onUpdated: () => void;
}

export function BarberTimeline({
  barbers,
  bookings,
  services,
  weekday,
  onUpdated,
}: BarberTimelineProps) {
  const isWide = useMediaQuery("(min-width: 1024px)");

  const dayOf = (barber: Barber) =>
    bookings
      .filter((b) => b.barberId === barber.id)
      .sort((a, b) => a.time.localeCompare(b.time));

  const list = (barber: Barber) => {
    if (barber.daysOff.includes(weekday)) {
      return <EmptyNote title={`${barber.name} is off today.`} />;
    }
    const day = dayOf(barber);
    if (day.length === 0) {
      return (
        <EmptyNote title="No bookings yet.">
          Walk-ins can take this chair.
        </EmptyNote>
      );
    }
    return (
      <ul className="grid gap-3">
        {day.map((booking) => (
          <TimelineBooking
            key={booking.id}
            booking={booking}
            service={services.find((s) => s.id === booking.serviceId)}
            onUpdated={onUpdated}
          />
        ))}
      </ul>
    );
  };

  return (
    <section aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="mb-3 text-lg">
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
        <Tabs
          defaultValue={barbers.find((b) => !b.daysOff.includes(weekday))?.id}
        >
          <TabsList className="h-14 w-full">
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
    </section>
  );
}
