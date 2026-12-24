import type {
  Attention,
  Barber,
  BarberStats,
  Booking,
  BookingStatus,
  Client,
  DayAvailability,
  MessageLog,
  NewBooking,
  NewTimeOff,
  NewWaitlistEntry,
  NewWalkIn,
  QueueEntry,
  QueueState,
  Review,
  Service,
  ServiceInput,
  ShopSettings,
  Slot,
  TimeOff,
  TimeOffImpact,
} from "@/lib/types";

export type BookingErrorCode =
  | "blocked"
  | "slot-taken"
  | "not-found"
  | "invalid"
  | "signed-out"
  | "too-many";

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
  /** Deleted ones too, so old bookings keep their name: `onMenu()` gives the ones people can choose. */
  getServices(): Promise<Service[]>;
  /** Creates the service when `id` is missing, otherwise replaces it. */
  saveService(input: ServiceInput): Promise<Service>;
  /** Takes it off the menu. Bookings already made stay as they are and can still be moved. */
  deleteService(id: string): Promise<void>;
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
  /** For visitors, every id is masked except `mineId`: knowing an entry's id is what lets you leave the queue. */
  getQueue(mineId?: string): Promise<QueueState>;
  joinQueue(input: NewWalkIn): Promise<QueueEntry>;
  removeFromQueue(id: string): Promise<void>;
  /** Puts the walk-in in a free barber's chair now, as an "arrived" booking, so nobody can book over it. */
  serveWalkIn(id: string): Promise<Booking>;
  joinWaitlist(input: NewWaitlistEntry): Promise<void>;
  getSettings(): Promise<ShopSettings>;
  updateSettings(patch: Partial<ShopSettings>): Promise<ShopSettings>;
  /** Today and later, soonest first. */
  listTimeOff(): Promise<TimeOff[]>;
  /** What `addTimeOff` would do to existing bookings, without doing it. */
  previewTimeOff(input: NewTimeOff): Promise<TimeOffImpact>;
  addTimeOff(input: NewTimeOff): Promise<TimeOffImpact>;
  removeTimeOff(id: number): Promise<void>;
  getAttention(): Promise<Attention[]>;
  /** The latest 100 texts, newest first. */
  listMessages(): Promise<MessageLog>;
  retryMessage(id: number): Promise<void>;
}
