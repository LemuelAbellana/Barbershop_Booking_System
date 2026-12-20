import type {
  Barber,
  BarberStats,
  Booking,
  BookingStatus,
  Client,
  DayAvailability,
  NewBooking,
  NewWaitlistEntry,
  NewWalkIn,
  QueueEntry,
  Review,
  Service,
  ServiceInput,
  ShopSettings,
  Slot,
} from "@/lib/types";

export type BookingErrorCode =
  "blocked" | "slot-taken" | "not-found" | "invalid";

/** Thrown by writes. `message` is plain text the UI can show as is. */
export class BookingError extends Error {
  constructor(
    readonly code: BookingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

/** Dates are shop-local "YYYY-MM-DD" strings; ranges include both ends. */
export interface DataSource {
  getServices(): Promise<Service[]>;
  /** Creates the service when `id` is missing, otherwise replaces it. */
  saveService(input: ServiceInput): Promise<Service>;
  getBarbers(): Promise<Barber[]>;
  getBarber(slug: string): Promise<Barber | null>;
  getReviews(): Promise<Review[]>;
  getAvailability(input: {
    serviceId: string;
    barberId: string | "any";
    from: string;
    days: number;
    /** A booking to ignore, so a reschedule can pick its own slot again. */
    excludeBookingId?: string;
  }): Promise<DayAvailability[]>;
  /** Rejects with BookingError: "blocked", "slot-taken" or "invalid". `barberId: "any"` picks a free barber. */
  createBooking(input: NewBooking): Promise<Booking>;
  getBooking(id: string): Promise<Booking | null>;
  rescheduleBooking(id: string, slot: Slot): Promise<Booking>;
  cancelBooking(id: string): Promise<Booking>;
  listAppointments(range: {
    from: string;
    to: string;
    barberId?: string;
  }): Promise<Booking[]>;
  updateBookingStatus(id: string, status: BookingStatus): Promise<Booking>;
  /** Bookings (not cancelled), booked revenue (not no-shows) and no-shows per barber on one day. */
  getBarberStats(date: string): Promise<BarberStats[]>;
  listClients(): Promise<Client[]>;
  setClientBlocked(id: string, blocked: boolean): Promise<Client>;
  setClientNote(id: string, note: string): Promise<Client>;
  getQueue(): Promise<QueueEntry[]>;
  joinQueue(input: NewWalkIn): Promise<QueueEntry>;
  removeFromQueue(id: string): Promise<void>;
  joinWaitlist(input: NewWaitlistEntry): Promise<void>;
  getSettings(): Promise<ShopSettings>;
  updateSettings(patch: Partial<ShopSettings>): Promise<ShopSettings>;
}
