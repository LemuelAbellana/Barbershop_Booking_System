import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Barber, Booking, Service } from "@/lib/types";
import { CallLink } from "./CallLink";
import { timeRange } from "./bookingText";
import { StatusButtons } from "./StatusButtons";

interface NextClientCardProps {
  booking: Booking | undefined;
  barbers: Barber[];
  services: Service[];
  onUpdated: () => void;
}

export function NextClientCard({
  booking,
  barbers,
  services,
  onUpdated,
}: NextClientCardProps) {
  return (
    <section aria-labelledby="next-heading">
      <h2 id="next-heading" className="mb-3 text-xl">
        Next client
      </h2>
      <Card>
        {booking ? (
          <>
            <CardHeader>
              <CardTitle className="text-xl">{booking.customerName}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {timeRange(booking)} with{" "}
                {barbers.find((b) => b.id === booking.barberId)?.name}
              </p>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <div className="grid gap-1 text-sm">
                <p className="font-medium">
                  {services.find((s) => s.id === booking.serviceId)?.name}
                </p>
                <CallLink phone={booking.phone} />
                {booking.notes ? (
                  <p className="text-muted-foreground">Note: {booking.notes}</p>
                ) : null}
              </div>
              <div className="sm:w-80">
                <StatusButtons
                  key={booking.id}
                  booking={booking}
                  onUpdated={onUpdated}
                />
              </div>
            </CardContent>
          </>
        ) : (
          <CardContent>
            <p className="font-medium">No one left to serve today.</p>
            <p className="text-sm text-muted-foreground">
              Walk-ins can take the next free chair.
            </p>
          </CardContent>
        )}
      </Card>
    </section>
  );
}
