import { shop } from "@/config/shop";
import { getAvailability } from "@/lib/booking/slots";
import {
  type Booking,
  type Client,
  newBookingSchema,
  normalizePhone,
} from "@/lib/types";
import { BookingError, type DataSource } from "../source";
import {
  type Context,
  findBooking,
  findService,
  invalid,
  randomId,
  resolveBarber,
} from "./context";
import { upsert } from "./store";

type BookingMethods = Pick<
  DataSource,
  | "getAvailability"
  | "createBooking"
  | "getBooking"
  | "rescheduleBooking"
  | "cancelBooking"
  | "listAppointments"
  | "updateBookingStatus"
  | "getBarberStats"
>;

export function bookingMethods({ read, write }: Context): BookingMethods {
  return {
    getAvailability: ({ serviceId, barberId, from, days, excludeBookingId }) =>
      read((s) =>
        getAvailability({
          service: findService(s, serviceId),
          barbers: s.barbers,
          hours: s.settings.hours,
          bookings: s.bookings,
          barberId,
          from,
          days,
          now: s.now,
          ...(excludeBookingId ? { excludeBookingId } : {}),
        }),
      ),
    createBooking: (input) =>
      write((s, overlay) => {
        const parsed = newBookingSchema.safeParse(input);
        if (!parsed.success) {
          throw invalid(
            parsed.error.issues[0]?.message ??
              "Check your details and try again.",
          );
        }
        const d = parsed.data;
        const service = findService(s, d.serviceId);
        const phone = normalizePhone(d.phone);
        const existing = s.clients.find((c) => c.phone === phone);
        if (existing?.isBlocked) {
          throw new BookingError(
            "blocked",
            `This number can't book online. Call the shop on ${shop.contact.phone}.`,
          );
        }
        const barberId = resolveBarber(
          s,
          service,
          d.barberId,
          d.date,
          d.time,
          s.bookings,
        );
        const client: Client = existing ?? {
          id: `cl-${phone}`,
          name: d.fullName,
          phone,
          ...(d.email ? { email: d.email } : {}),
          isBlocked: false,
          visits: 0,
        };
        if (!existing) overlay.clients = upsert(overlay.clients, client);
        const booking: Booking = {
          id: randomId("DG"),
          serviceId: service.id,
          barberId,
          date: d.date,
          time: d.time,
          durationMin: service.durationMin,
          price: service.price,
          status: "confirmed",
          clientId: client.id,
          customerName: d.fullName,
          phone,
          ...(d.email ? { email: d.email } : {}),
          ...(d.notes ? { notes: d.notes } : {}),
          createdAt: s.now.toISOString(),
        };
        overlay.bookings = upsert(overlay.bookings, booking);
        return booking;
      }),
    getBooking: (id) =>
      read((s) => s.bookings.find((b) => b.id === id) ?? null),
    rescheduleBooking: (id, slot) =>
      write((s, overlay) => {
        const booking = findBooking(s, id);
        if (booking.status !== "confirmed") {
          throw invalid("Only upcoming bookings can be moved.");
        }
        const others = s.bookings.filter((b) => b.id !== id);
        const barberId = resolveBarber(
          s,
          findService(s, booking.serviceId),
          slot.barberId,
          slot.date,
          slot.time,
          others,
        );
        const moved: Booking = {
          ...booking,
          barberId,
          date: slot.date,
          time: slot.time,
        };
        overlay.bookings = upsert(overlay.bookings, moved);
        return moved;
      }),
    cancelBooking: (id) =>
      write((s, overlay) => {
        const cancelled: Booking = {
          ...findBooking(s, id),
          status: "cancelled",
        };
        overlay.bookings = upsert(overlay.bookings, cancelled);
        return cancelled;
      }),
    listAppointments: ({ from, to, barberId }) =>
      read((s) =>
        s.bookings
          .filter(
            (b) =>
              b.date >= from &&
              b.date <= to &&
              (!barberId || b.barberId === barberId),
          )
          .sort((a, b) =>
            `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`),
          ),
      ),
    updateBookingStatus: (id, status) =>
      write((s, overlay) => {
        const updated: Booking = { ...findBooking(s, id), status };
        overlay.bookings = upsert(overlay.bookings, updated);
        return updated;
      }),
    getBarberStats: (date) =>
      read((s) =>
        s.barbers.map((barber) => {
          const day = s.bookings.filter(
            (b) =>
              b.barberId === barber.id &&
              b.date === date &&
              b.status !== "cancelled",
          );
          const booked = day.filter((b) => b.status !== "no-show");
          return {
            barberId: barber.id,
            bookings: day.length,
            revenue: booked.reduce((sum, b) => sum + b.price, 0),
            noShows: day.length - booked.length,
          };
        }),
      ),
  };
}
