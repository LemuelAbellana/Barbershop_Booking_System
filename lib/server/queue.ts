import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import {
  assignBarber,
  isBarberFree,
  isWorking,
  LUNCH_MIN,
  openStatus,
} from "@/lib/booking/slots";
import type { DataSource } from "@/lib/data/source";
import { minutesOf, timeOf, toShopDate, toShopTime } from "@/lib/format";
import {
  type QueueEntry,
  newWalkInSchema,
  normalizePhone,
  onMenu,
} from "@/lib/types";
import {
  type Ctx,
  type Schedule,
  invalid,
  loadSchedule,
  newId,
  notFound,
  parse,
  toBooking,
} from "./context";
import { type Db, isOverlapError } from "./db/client";
import * as t from "./db/schema";
import { enqueue, texts } from "./messages";

type Methods = Pick<
  DataSource,
  "getQueue" | "joinQueue" | "removeFromQueue" | "serveWalkIn"
>;
type Row = typeof t.queueEntries.$inferSelect;

const MAX_WAITING = 30;
/** Used while we don't know which service someone wants. */
const TYPICAL_MIN = 30;

const loadLine = (db: Db, today: string): Promise<Row[]> =>
  db
    .select()
    .from(t.queueEntries)
    .where(eq(t.queueEntries.date, today))
    .orderBy(asc(t.queueEntries.sort));

/**
 * Minutes until each person's turn, and for someone who joins now. Plays the line forward: everyone gets the first
 * barber who does their service and has room between bookings and lunch, the same rule `serveWalkIn` follows.
 */
function waitsFor(line: Row[], schedule: Schedule, now: Date) {
  const { barbers, timeOff } = schedule;
  const today = toShopDate(now);
  const nowMin = minutesOf(toShopTime(now));
  const bookings: Parameters<typeof isBarberFree>[4] = [...schedule.bookings];
  /** Holds the first chair that fits and returns the wait, or null when nobody at work today can do it. */
  const seat = (minutes: number, serviceId?: string) => {
    const able = barbers.filter(
      (b) =>
        isWorking(b, today, timeOff) &&
        (!serviceId || b.serviceIds.includes(serviceId)),
    );
    // A chair only comes free when a booking or a lunch ends.
    const starts = [
      nowMin,
      ...able.map((b) => minutesOf(b.lunchStart) + LUNCH_MIN),
      ...bookings.map((b) => minutesOf(b.time) + b.durationMin),
    ]
      .filter((start) => start >= nowMin)
      .sort((a, b) => a - b);
    for (const start of starts) {
      const barber = able.find((b) =>
        isBarberFree(b, today, start, start + minutes, bookings, timeOff),
      );
      if (!barber) continue;
      bookings.push({
        barberId: barber.id,
        date: today,
        time: timeOf(start),
        durationMin: minutes,
        status: "arrived",
      });
      return Math.ceil((start - nowMin) / 5) * 5;
    }
    return null;
  };
  let last = 0;
  const waits = line.map((row) => {
    const service = schedule.services.find((s) => s.id === row.serviceId);
    last = seat(service?.durationMin ?? TYPICAL_MIN, row.serviceId) ?? last;
    return last;
  });
  return { waits, newcomer: seat(TYPICAL_MIN) ?? last };
}

const isDoneToday = (
  serviceId: string,
  { barbers, timeOff }: Pick<Schedule, "barbers" | "timeOff">,
  today: string,
) =>
  barbers.some(
    (b) => b.serviceIds.includes(serviceId) && isWorking(b, today, timeOff),
  );

const toEntry = (
  row: Row,
  estimatedWaitMin: number,
  isOwner: boolean,
): QueueEntry => ({
  id: row.id,
  name: row.name,
  serviceId: row.serviceId,
  barberId: "any",
  estimatedWaitMin,
  ...(isOwner && row.phone ? { phone: row.phone } : {}),
});

export function queueMethods(ctx: Ctx): Methods {
  /** One change to today's line at a time. Whoever it moves to the front gets a text. */
  const changeLine = <T>(change: (tx: Db, line: Row[]) => Promise<T>) =>
    ctx.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext('queue_entries'))`,
      );
      const today = toShopDate(ctx.now());
      const before = await loadLine(tx, today);
      const result = await change(tx, before);
      const [next] = await loadLine(tx, today);
      if (before[0] && next?.phone && next.id !== before[0].id)
        await enqueue(tx, {
          isOwner: ctx.isOwner,
          kind: "queue-next",
          phone: next.phone,
          body: texts.queueNext(),
          dedupeKey: `queue-next:${next.id}`,
        });
      return result;
    });

  return {
    async getQueue(mineId) {
      const today = toShopDate(ctx.now());
      const [line, schedule] = await Promise.all([
        loadLine(ctx.db, today),
        loadSchedule(ctx.db, today, today),
      ]);
      const { waits, newcomer } = waitsFor(line, schedule, ctx.now());
      const entries = line.map((row, i) => {
        const entry = toEntry(row, waits[i] ?? 0, ctx.isOwner);
        return ctx.isOwner || row.id === mineId
          ? entry
          : {
              ...entry,
              id: String(i + 1),
              name: row.name.split(/\s+/)[0] ?? "",
            };
      });
      return { entries, newcomerWaitMin: newcomer };
    },

    async joinQueue(input) {
      const { name, serviceId, ...rest } = parse(newWalkInSchema, input);
      const phone = rest.phone ? normalizePhone(rest.phone) : null;
      return changeLine(async (tx, line) => {
        const now = ctx.now();
        const today = toShopDate(now);
        const schedule = await loadSchedule(tx, today, today);
        if (!onMenu(schedule.services).some((s) => s.id === serviceId))
          throw notFound("service");
        if (
          schedule.timeOff.some((off) => off.barberId === "shop") ||
          !openStatus(schedule.hours, now).isOpen
        )
          throw invalid(
            "The shop is closed right now. Book a time online, or join the line when we're open.",
          );
        if (!isDoneToday(serviceId, schedule, today))
          throw invalid(
            "Nobody who does this service is in today. Pick another one, or book online.",
          );
        if (phone && line.some((row) => row.phone === phone))
          throw invalid("This number is already in the queue.");
        if (line.length >= MAX_WAITING)
          throw invalid("The line is full right now. Book a time online.");
        const [row] = await tx
          .insert(t.queueEntries)
          .values({
            id: newId("Q"),
            name,
            phone,
            serviceId,
            date: today,
          })
          .returning();
        if (!row) throw new Error("The walk-in was not saved.");
        const { waits } = waitsFor([...line, row], schedule, now);
        return toEntry(row, waits.at(-1) ?? 0, ctx.isOwner);
      });
    },

    async removeFromQueue(id) {
      const entryId = parse(z.string().max(100), id);
      await changeLine((tx) =>
        tx.delete(t.queueEntries).where(eq(t.queueEntries.id, entryId)),
      );
    },

    async serveWalkIn(id) {
      let minutes = 0;
      const nobodyFree = () =>
        invalid(`No barber is free for ${minutes} minutes yet.`);
      try {
        return await changeLine(async (tx, line) => {
          const entry = line.find((row) => row.id === id);
          if (!entry) throw notFound("walk-in");
          const now = ctx.now();
          const today = toShopDate(now);
          const { services, barbers, bookings, timeOff } = await loadSchedule(
            tx,
            today,
            today,
          );
          const service = services.find((s) => s.id === entry.serviceId);
          if (!service) throw notFound("service");
          if (!isDoneToday(service.id, { barbers, timeOff }, today))
            throw invalid(
              `Nobody who does ${service.name} is in today. Remove ${entry.name} from the line, or change who does it under Services.`,
            );
          minutes = service.durationMin;
          const startMin = minutesOf(toShopTime(now));
          const free = barbers
            .filter(
              (b) =>
                b.serviceIds.includes(service.id) &&
                isBarberFree(
                  b,
                  today,
                  startMin,
                  startMin + minutes,
                  bookings,
                  timeOff,
                ),
            )
            .map((b) => b.id);
          if (free.length === 0) throw nobodyFree();
          const [client] = entry.phone
            ? await tx
                .select({ id: t.clients.id })
                .from(t.clients)
                .where(eq(t.clients.phone, entry.phone))
            : [];
          const [booking] = await tx
            .insert(t.bookings)
            .values({
              id: newId("DG"),
              serviceId: service.id,
              barberId: assignBarber(free, bookings, today),
              clientId: client?.id ?? null,
              date: today,
              startMin,
              durationMin: minutes,
              price: service.price,
              status: "arrived",
              customerName: entry.name,
              phone: entry.phone ?? "",
              createdAt: now,
            })
            .returning();
          if (!booking) throw new Error("The walk-in's booking was not saved.");
          await tx.delete(t.queueEntries).where(eq(t.queueEntries.id, id));
          return toBooking(booking);
        });
      } catch (error) {
        // Someone booked that chair online in the same moment.
        if (isOverlapError(error)) throw nobodyFree();
        throw error;
      }
    },
  };
}
