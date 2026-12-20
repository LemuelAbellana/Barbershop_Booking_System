import { z } from "zod";

// Dates are shop-local "YYYY-MM-DD", times are shop-local 24h "HH:mm". Weekdays are 0 (Sunday) to 6 (Saturday).
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-01-08.")
  // 2027-02-31 and 2027-13-01 match the pattern but roll over or are invalid.
  .refine((d) => {
    const parsed = new Date(`${d}T00:00:00Z`);
    return (
      !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(d)
    );
  }, "Use a date that exists, like 2027-01-08.");
const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:30.");

export const SERVICE_CATEGORIES = [
  "Haircuts",
  "Beard",
  "Extras",
  "Combos",
] as const;

const serviceSchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, "Enter a service name.")
    .max(80, "Keep the name under 80 characters."),
  category: z.enum(SERVICE_CATEGORIES),
  description: z
    .string()
    .trim()
    .min(1, "Add a short description.")
    .max(300, "Keep the description under 300 characters."),
  price: z
    .number()
    .int("Enter a whole peso amount.")
    .min(0, "Price can't be negative.")
    .max(10_000, "Price can't be more than 10,000 pesos."),
  durationMin: z
    .number()
    .int()
    .min(5, "Duration must be at least 5 minutes.")
    .max(240),
  isPopular: z.boolean(),
  depositRequired: z.boolean(),
});
export type Service = z.infer<typeof serviceSchema>;
export const serviceInputSchema = serviceSchema.partial({ id: true });
export type ServiceInput = z.infer<typeof serviceInputSchema>;

export interface Barber {
  /** Same as `slug`. */
  id: string;
  slug: string;
  name: string;
  specialty: string;
  bio: string;
  rating: number;
  reviewCount: number;
  /** Weekdays off, 0 is Sunday. */
  daysOff: number[];
  /** Start of a 1-hour lunch break, "HH:mm". */
  lunchStart: string;
  serviceIds: string[];
}

export interface Review {
  id: string;
  /** First name and last initial, like "Carlo D.". */
  author: string;
  rating: number;
  text: string;
  date: string;
  barberId?: string;
}

export const BOOKING_STATUSES = [
  "confirmed",
  "arrived",
  "done",
  "no-show",
  "cancelled",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Slot {
  /** A barber id. For a reschedule, "any" lets the shop pick. */
  barberId: string;
  date: string;
  time: string;
}

export interface Booking extends Slot {
  id: string;
  serviceId: string;
  durationMin: number;
  price: number;
  status: BookingStatus;
  clientId: string;
  customerName: string;
  /** Normalized, 09XXXXXXXXX. */
  phone: string;
  email?: string;
  notes?: string;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  /** Normalized, 09XXXXXXXXX. */
  phone: string;
  email?: string;
  note?: string;
  isBlocked: boolean;
  visits: number;
  lastVisit?: string;
}

export const clientNoteSchema = z
  .string()
  .trim()
  .max(300, "Keep notes under 300 characters.");

export interface QueueEntry {
  id: string;
  name: string;
  serviceId: string;
  /** A barber id, or "any". */
  barberId: string;
  estimatedWaitMin: number;
}

const hoursRange = z.object({
  day: z.number().int().min(0).max(6),
  open: timeSchema,
  close: timeSchema,
});
const dayHoursSchema = z.union([
  hoursRange.refine(
    (h) => h.open < h.close,
    "Closing time must be after opening time.",
  ),
  z.object({ day: z.number().int().min(0).max(6), closed: z.literal(true) }),
]);
export type DayHours = z.infer<typeof dayHoursSchema>;

export const settingsSchema = z.object({
  hours: z.array(dayHoursSchema).length(7),
  cancellationHours: z.number().int().min(0).max(72),
  depositEnabled: z.boolean(),
});
export type ShopSettings = z.infer<typeof settingsSchema>;

export interface AvailableSlot {
  time: string;
  /** Barbers free at this time. One entry when a single barber was asked for. */
  barberIds: string[];
}
export interface DayAvailability {
  date: string;
  /** "closed": shop shut that day. "full": open but no slot left (or none left today). */
  status: "open" | "full" | "closed";
  slots: AvailableSlot[];
}

/** Philippine mobile: 09XXXXXXXXX, +639XXXXXXXXX or 639XXXXXXXXX, spaces and dashes allowed. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/[\s\-().]/g, "");
  return digits.replace(/^\+?63/, "0");
}
const isPhMobile = (input: string) => /^09\d{9}$/.test(normalizePhone(input));

export const detailsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Keep your name under 80 characters."),
  phone: z
    .string()
    .trim()
    .refine(isPhMobile, "Enter a Philippine mobile number like 0917 000 0000."),
  email: z
    .union([
      z.literal(""),
      z.email("Enter a valid email like name@example.com."),
    ])
    .optional(),
  notes: z
    .string()
    .trim()
    .max(300, "Keep notes under 300 characters.")
    .optional(),
});
export type Details = z.infer<typeof detailsSchema>;

const bookingChoiceSchema = z.object({
  serviceId: z.string().min(1),
  barberId: z.string().min(1),
  date: dateSchema,
  time: timeSchema,
});
export const newBookingSchema = bookingChoiceSchema.extend(detailsSchema.shape);
export type NewBooking = z.infer<typeof newBookingSchema>;

export const newWaitlistSchema = z.object({
  serviceId: z.string().min(1),
  barberId: z.string().min(1),
  date: dateSchema,
  fullName: detailsSchema.shape.fullName,
  phone: detailsSchema.shape.phone,
});
export type NewWaitlistEntry = z.infer<typeof newWaitlistSchema>;

export const newWalkInSchema = z.object({
  name: detailsSchema.shape.fullName,
  serviceId: z.string().min(1),
});
export type NewWalkIn = z.infer<typeof newWalkInSchema>;

export interface BarberStats {
  barberId: string;
  bookings: number;
  revenue: number;
  noShows: number;
}

/** URL params of /book. A bad value is dropped, so the page falls back to the step before. */
export const bookingParamsSchema = z.object({
  service: z.string().min(1).optional().catch(undefined),
  barber: z.string().min(1).optional().catch(undefined),
  date: dateSchema.optional().catch(undefined),
  time: timeSchema.optional().catch(undefined),
});
export type BookingParams = z.infer<typeof bookingParamsSchema>;
