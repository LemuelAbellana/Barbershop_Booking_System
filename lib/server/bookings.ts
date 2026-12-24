import { and, asc, eq, gt, gte, isNull, lte, or } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";
import { z } from "zod";

import { shop } from "@/config/shop";
import { assignBarber, getAvailability } from "@/lib/booking/slots";
import { BookingError, type DataSource } from "@/lib/data/source";
import { addDays, minutesOf, toShopDate } from "@/lib/format";
import {
  type Booking,
  BOOKING_STATUSES,
  newBookingSchema,
  normalizePhone,
  type Service,
  type Slot,
} from "@/lib/types";
import {
  type Ctx,
  invalid,
  loadBarbers,
  loadSchedule,
  newId,
  notFound,
  parse,
  type Schedule,
  toBooking,
} from "./context";
import {
  barberName,
  chairTime,
  hasStarted,
  isUpcoming,
  lockDays,
  refuseBlocked,
  retryOverlap,
  slotTaken,
  updateNoShowBlock,
} from "./bookingRules";
import { type Db, isOverlapError } from "./db/client";
import * as t from "./db/schema";
import { enqueue, texts } from "./messages";
import {
  findOnMenu,
  findService,
  leaveWaitlist,
  MAX_DAYS,
  offerToWaitlist,
  refuseFarDate,
} from "./waitlist";

type Methods = Pick<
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

const { date: dateSchema, serviceId: idSchema } = newBookingSchema.shape;
const slotSchema = newBookingSchema.pick({
  barberId: true,
  date: true,
  time: true,
});
const availabilitySchema = z.object({
  serviceId: idSchema,
  barberId: idSchema,
  from: dateSchema,
  days: z
    .int("Ask for a whole number of days.")
    .min(1, "Ask for at least 1 day.")
    .max(MAX_DAYS, `Ask for at most ${MAX_DAYS} days.`),
  excludeBookingId: z.string().optional(),
});
const rangeSchema = z
  .object({ from: dateSchema, to: dateSchema, barberId: idSchema.optional() })
  .refine(
    (r) => r.to < addDays(r.from, MAX_DAYS),
    `Ask for at most ${MAX_DAYS} days.`,
  );

/** Reads a booking and keeps others from changing it until the transaction ends. */
async function lockBooking(tx: Db, id: string): Promise<Booking> {
  const [row] = await tx
    .select()
    .from(t.bookings)
    .where(eq(t.bookings.id, id))
    .for("update");
  if (!row) throw notFound("booking");
  return toBooking(row);
}

async function updateBooking(
  tx: Db,
  id: string,
  values: PgUpdateSetSource<typeof t.bookings>,
): Promise<Booking> {
  const [row] = await tx
    .update(t.bookings)
    .set(values)
    .where(eq(t.bookings.id, id))
    .returning();
  if (!row) throw notFound("booking");
  return toBooking(row);
}

/** The barbers who can take that slot, or a "slot-taken" error. */
function freeBarbers(
  schedule: Schedule,
  service: Service,
  slot: Slot,
  now: Date,
): string[] {
  const [day] = getAvailability({
    ...schedule,
    service,
    barberId: slot.barberId,
    from: slot.date,
    days: 1,
    now,
  });
  const free = day?.slots.find((s) => s.time === slot.time);
  if (!free) throw slotTaken();
  return free.barberIds;
}

/** Tells the client and offers the time to the waitlist. */
async function announceCancelled(
  tx: Db,
  booking: Booking,
  now: Date,
  isOwner: boolean,
) {
  await enqueue(tx, {
    isOwner,
    kind: "cancelled",
    phone: booking.phone,
    body: texts.cancelled(booking),
    dedupeKey: `cancelled:${booking.id}:${now.getTime()}`,
  });
  await offerToWaitlist(tx, now, booking.date, booking);
}

export function bookingMethods({ db, now, isOwner }: Ctx): Methods {
  /** Visitors never get the client id: anyone can book with someone else's number. */
  const reply = ({ clientId, ...booking }: Booking): Booking =>
    isOwner && clientId ? { ...booking, clientId } : booking;

  return {
    getAvailability: async (input) => {
      const { serviceId, ...ask } = parse(availabilitySchema, input);
      const today = toShopDate(now());
      if (ask.from < addDays(today, -366) || ask.from > addDays(today, 366))
        throw invalid("Pick a date closer to today.");
      const schedule = await loadSchedule(
        db,
        ask.from,
        addDays(ask.from, ask.days - 1),
      );
      const service = findService(schedule.services, serviceId);
      return getAvailability({ ...schedule, ...ask, service, now: now() });
    },

    createBooking: async (input) => {
      const d = parse(newBookingSchema, input);
      refuseFarDate(d.date, now());
      const phone = normalizePhone(d.phone);
      return retryOverlap(db, async (tx) => {
        await lockDays(tx, d.date);
        const schedule = await loadSchedule(tx, d.date, d.date);
        const service = findOnMenu(schedule.services, d.serviceId);
        // The no-op update locks the client, so two bookings at once can't both slip under the limit.
        const [client] = await tx
          .insert(t.clients)
          .values({
            id: newId("CL"),
            name: d.fullName,
            phone,
            email: d.email || null,
            createdAt: now(),
          })
          .onConflictDoUpdate({ target: t.clients.phone, set: { phone } })
          .returning();
        if (!client) throw new Error("The client was not saved.");
        // The same person asking again right away: their first answer got lost on the way.
        const [repeat] = await tx
          .select()
          .from(t.bookings)
          .where(
            and(
              eq(t.bookings.clientId, client.id),
              eq(t.bookings.customerName, d.fullName),
              eq(t.bookings.serviceId, service.id),
              eq(t.bookings.date, d.date),
              eq(t.bookings.startMin, minutesOf(d.time)),
              eq(t.bookings.status, "confirmed"),
              d.barberId === "any"
                ? undefined
                : eq(t.bookings.barberId, d.barberId),
              gt(t.bookings.createdAt, new Date(now().getTime() - 5 * 60_000)),
            ),
          );
        if (repeat) return reply(toBooking(repeat));
        const free = freeBarbers(schedule, service, d, now());
        // After the slot check, so a taken time can't be used to find out who is blocked.
        refuseBlocked(client);
        const upcoming = await tx.$count(
          t.bookings,
          and(
            eq(t.bookings.phone, phone),
            eq(t.bookings.status, "confirmed"),
            isUpcoming(now()),
          ),
        );
        if (upcoming >= shop.policies.maxUpcomingBookings)
          throw invalid(
            `This number already has ${upcoming} upcoming bookings. Cancel one first, or call the shop on ${shop.contact.phone}.`,
          );
        const [row] = await tx
          .insert(t.bookings)
          .values({
            id: newId("DG"),
            serviceId: service.id,
            barberId: assignBarber(free, schedule.bookings, d.date),
            clientId: client.id,
            date: d.date,
            startMin: minutesOf(d.time),
            durationMin: service.durationMin,
            price: service.price,
            status: "confirmed",
            customerName: d.fullName,
            phone,
            email: d.email || null,
            notes: d.notes || null,
            createdAt: now(),
          })
          .returning();
        if (!row) throw new Error("The booking was not saved.");
        const booking = toBooking(row);
        await leaveWaitlist(tx, phone, d.date);
        await enqueue(tx, {
          kind: "confirmation",
          phone,
          body: texts.confirmation(
            booking,
            barberName(schedule.barbers, booking.barberId),
            booking.id,
          ),
          dedupeKey: `confirmation:${booking.id}`,
        });
        return reply(booking);
      });
    },

    getBooking: async (rawId) => {
      const id = parse(idSchema, rawId);
      const [row] = await db
        .select()
        .from(t.bookings)
        .where(eq(t.bookings.id, id));
      if (!row) return null;
      const booking = reply(toBooking(row));
      if (row.status !== "confirmed" || hasStarted(booking, now()))
        return booking;
      const daysOff = await db.$count(
        t.timeOff,
        and(
          eq(t.timeOff.date, row.date),
          or(isNull(t.timeOff.barberId), eq(t.timeOff.barberId, row.barberId)),
        ),
      );
      return daysOff > 0 ? { ...booking, needsNewTime: true } : booking;
    },

    rescheduleBooking: async (rawId, rawSlot) => {
      const id = parse(idSchema, rawId);
      const slot = parse(slotSchema, rawSlot);
      refuseFarDate(slot.date, now());
      return retryOverlap(db, async (tx) => {
        await lockDays(tx, slot.date);
        const old = await lockBooking(tx, id);
        if (old.status !== "confirmed" || hasStarted(old, now()))
          throw invalid("Only upcoming bookings can be moved.");
        if (!isOwner && old.clientId) {
          const [client] = await tx
            .select()
            .from(t.clients)
            .where(eq(t.clients.id, old.clientId));
          refuseBlocked(client);
        }
        const isSameTime = old.date === slot.date && old.time === slot.time;
        if (isSameTime && slot.barberId === old.barberId) return reply(old);

        const all = await loadSchedule(tx, slot.date, slot.date);
        const bookings = all.bookings.filter((b) => b.id !== id);
        const service = {
          ...findService(all.services, old.serviceId),
          durationMin: old.durationMin,
        };
        const free = freeBarbers({ ...all, bookings }, service, slot, now());
        // "Any barber" at the time they already have: nothing to change while their own barber is free.
        if (isSameTime && free.includes(old.barberId)) return reply(old);

        const moved = await updateBooking(tx, id, {
          barberId: assignBarber(free, bookings, slot.date),
          date: slot.date,
          startMin: minutesOf(slot.time),
        });
        await leaveWaitlist(tx, moved.phone, moved.date);
        await enqueue(tx, {
          isOwner,
          kind: "moved",
          phone: moved.phone,
          body: texts.moved(
            moved,
            barberName(all.barbers, moved.barberId),
            moved.id,
          ),
          // The moment is part of the key: moving away and back again is a new event.
          dedupeKey: `moved:${id}:${moved.barberId}:${moved.date}:${moved.time}:${now().getTime()}`,
        });
        await offerToWaitlist(tx, now(), old.date, old);
        return reply(moved);
      });
    },

    cancelBooking: async (rawId) => {
      const id = parse(idSchema, rawId);
      return db.transaction(async (tx) => {
        const booking = await lockBooking(tx, id);
        if (booking.status === "cancelled") return reply(booking);
        if (booking.status !== "confirmed" || hasStarted(booking, now()))
          throw invalid("Only upcoming bookings can be cancelled.");
        const cancelled = await updateBooking(tx, id, { status: "cancelled" });
        await announceCancelled(tx, cancelled, now(), isOwner);
        return reply(cancelled);
      });
    },

    listAppointments: async (input) => {
      const { from, to, barberId } = parse(rangeSchema, input);
      const rows = await db
        .select()
        .from(t.bookings)
        .where(
          and(
            gte(t.bookings.date, from),
            lte(t.bookings.date, to),
            barberId ? eq(t.bookings.barberId, barberId) : undefined,
          ),
        )
        .orderBy(
          asc(t.bookings.date),
          asc(t.bookings.startMin),
          asc(t.bookings.id),
        );
      return rows.map(toBooking);
    },

    updateBookingStatus: async (rawId, rawStatus) => {
      const id = parse(idSchema, rawId);
      const status = parse(
        z.enum(BOOKING_STATUSES, "Pick a status from the list."),
        rawStatus,
      );
      try {
        return await db.transaction(async (tx) => {
          const before = await lockBooking(tx, id);
          if (before.status === status) return before;
          const after = await updateBooking(tx, id, {
            status,
            ...chairTime(before, status, now()),
          });
          // Tidying up an old booking frees no time, and a text about it would only confuse.
          if (status === "cancelled" && !hasStarted(after, now()))
            await announceCancelled(tx, after, now(), isOwner);
          const isNoShow = status === "no-show";
          if (after.clientId && (isNoShow || before.status === "no-show"))
            await updateNoShowBlock(tx, after.clientId, isNoShow);
          return after;
        });
      } catch (error) {
        if (!isOverlapError(error)) throw error;
        throw new BookingError(
          "slot-taken",
          "Another booking has that time now, so this one can't come back.",
        );
      }
    },

    getBarberStats: async (rawDate) => {
      const date = parse(dateSchema, rawDate);
      const [barbers, rows] = await Promise.all([
        loadBarbers(db),
        db.select().from(t.bookings).where(eq(t.bookings.date, date)),
      ]);
      return barbers.map(({ id: barberId }) => {
        const day = rows.filter(
          (b) => b.barberId === barberId && b.status !== "cancelled",
        );
        const booked = day.filter((b) => b.status !== "no-show");
        return {
          barberId,
          bookings: day.length,
          revenue: booked.reduce((sum, b) => sum + b.price, 0),
          noShows: day.length - booked.length,
        };
      });
    },
  };
}
