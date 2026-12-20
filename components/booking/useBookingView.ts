import { useCallback } from "react";

import { data } from "@/lib/data";
import type { Barber, Booking } from "@/lib/types";
import { useLoad } from "@/components/data/useLoad";

async function loadBookingView(id: string) {
  const [booking, services, barbers] = await Promise.all([
    data.getBooking(id),
    data.getServices(),
    data.getBarbers(),
  ]);
  if (!booking) return null;
  return {
    booking,
    service: services.find((s) => s.id === booking.serviceId),
    barbers,
  };
}

/** The booking with its service and all barbers, or null when the id is unknown. */
export function useBookingView(id: string | undefined) {
  const load = useCallback(
    () => (id ? loadBookingView(id) : Promise.resolve(null)),
    [id],
  );
  return useLoad(load);
}

/** The barber on the booking as it is now: a move to "any barber" can change who it is. */
export function barberNameOf(view: { booking: Booking; barbers: Barber[] }) {
  return (
    view.barbers.find((b) => b.id === view.booking.barberId)?.name ??
    "Your barber"
  );
}
