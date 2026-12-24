import { MailIcon } from "lucide-react";

import { CancelDialog } from "@/components/booking/CancelDialog";
import { LinkButton } from "@/components/site/LinkButton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDateLong, formatPrice, shopInstant } from "@/lib/format";
import type { Barber, Booking, Service } from "@/lib/types";
import { CallLink } from "./CallLink";
import { timeRange } from "./bookingText";
import { StatusButtons } from "./StatusButtons";

interface AppointmentDetailProps {
  booking: Booking | undefined;
  barbers: Barber[];
  services: Service[];
  onClose: () => void;
  onUpdated: () => void;
}

export function AppointmentDetail({
  booking,
  barbers,
  services,
  onClose,
  onUpdated,
}: AppointmentDetailProps) {
  return (
    <Sheet open={Boolean(booking)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md [&_[data-slot=sheet-close]]:size-11">
        {booking ? (
          <>
            <SheetHeader>
              <SheetTitle>{booking.customerName}</SheetTitle>
              <SheetDescription>
                {formatDateLong(booking.date)}, {timeRange(booking)}
              </SheetDescription>
            </SheetHeader>
            <div className="grid gap-5 overflow-y-auto px-4 pb-4">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Service</dt>
                <dd>
                  {services.find((s) => s.id === booking.serviceId)?.name}
                </dd>
                <dt className="text-muted-foreground">Barber</dt>
                <dd>{barbers.find((b) => b.id === booking.barberId)?.name}</dd>
                <dt className="text-muted-foreground">Price</dt>
                <dd>{formatPrice(booking.price)}</dd>
                <dt className="text-muted-foreground">Booking</dt>
                <dd className="break-all">{booking.id}</dd>
                {booking.notes ? (
                  <>
                    <dt className="text-muted-foreground">Note</dt>
                    <dd>{booking.notes}</dd>
                  </>
                ) : null}
              </dl>
              <div className="grid gap-1 text-sm">
                <CallLink phone={booking.phone} />
                {booking.email ? (
                  <a
                    href={`mailto:${booking.email}`}
                    className="inline-flex min-h-11 w-fit items-center gap-2 break-all underline underline-offset-4"
                  >
                    <MailIcon aria-hidden className="size-4" />
                    {booking.email}
                  </a>
                ) : null}
              </div>
              <StatusButtons
                key={booking.id}
                booking={booking}
                onUpdated={onUpdated}
              />
              {booking.status === "confirmed" &&
              shopInstant(booking.date, booking.time) > new Date() ? (
                <div className="grid grid-cols-2 gap-2 border-t pt-5">
                  <LinkButton
                    href={`/booking/${booking.id}`}
                    variant="outline"
                    className="h-12"
                  >
                    Move booking
                  </LinkButton>
                  <CancelDialog
                    booking={booking}
                    onCancelled={onUpdated}
                    description={`${booking.phone ? `${booking.customerName} gets a text. ` : ""}Anyone on that day's waitlist is offered the time.`}
                  />
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
