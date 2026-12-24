import { and, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";

import { shop } from "@/config/shop";
import { formatDate, formatTime } from "@/lib/format";
import type { MessageKind, Slot } from "@/lib/types";
import type { Db } from "./db/client";
import * as t from "./db/schema";

const siteUrl = () =>
  (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
const bookingLink = (id: string) => `${siteUrl()}/booking/${id}`;
export const bookLink = (params: Record<string, string>) =>
  `${siteUrl()}/book?${new URLSearchParams(params)}`;

const when = (slot: Pick<Slot, "date" | "time">) =>
  `${formatDate(slot.date)}, ${formatTime(slot.time)}`;

/**
 * The words we text. Never put a client's name, notes or any other typed text in here: anyone can book with
 * someone else's number, so typed text would let a stranger send their own words from the shop.
 * Plain ASCII only: one other character (a peso sign, a curly quote) more than halves what fits in one paid text.
 */
export const texts = {
  confirmation: (slot: Slot, barber: string, id: string) =>
    `${shop.name}: You're booked with ${barber}, ${when(slot)}. Change or cancel: ${bookingLink(id)}`,
  moved: (slot: Slot, barber: string, id: string) =>
    `${shop.name}: Your booking moved to ${when(slot)} with ${barber}. Details: ${bookingLink(id)}`,
  cancelled: (slot: Slot) =>
    `${shop.name}: Your booking on ${when(slot)} is cancelled. Book again: ${siteUrl()}/book`,
  reminder: (slot: Slot, barber: string, id: string) =>
    `${shop.name}: See you tomorrow, ${formatTime(slot.time)} with ${barber}. Can't make it? ${bookingLink(id)}`,
  waitlist: (date: string, link: string) =>
    `${shop.name}: A time opened up on ${formatDate(date)}. First to book gets it: ${link}`,
  barberChanged: (slot: Slot, barber: string, id: string) =>
    `${shop.name}: ${barber} will take your booking on ${when(slot)}. Same time and price. Details: ${bookingLink(id)}`,
  pickNewTime: (slot: Slot, id: string) =>
    `${shop.name}: Sorry, we can't make your booking on ${when(slot)}. Pick a new time: ${bookingLink(id)}`,
  queueNext: () => `${shop.name}: You're next. Please come to the shop now.`,
};

/** Texts a visitor can set off, to any number they type. The others only follow from what the owner or the clock does. */
const VISITOR_KINDS: MessageKind[] = [
  "confirmation",
  "moved",
  "cancelled",
  "waitlist",
  "queue-next",
];
const MAX_VISITOR_TEXTS_PER_DAY = 6;

/**
 * Records a text in the same transaction as the change that caused it. The sender picks it up right after.
 * `dedupeKey` names the event, so running the same step twice still sends one text. Beyond the daily limit for one
 * number a text is only recorded, so nobody can use the shop to flood someone (or to spend its text credits).
 * What the owner does (`isOwner`) always goes out: that client can't know about it otherwise.
 */
export async function enqueue(
  db: Db,
  {
    isOwner = false,
    ...message
  }: {
    isOwner?: boolean;
    kind: MessageKind;
    phone: string;
    body: string;
    dedupeKey: string;
  },
) {
  if (!message.phone) return;
  let isOverLimit = false;
  if (!isOwner && VISITOR_KINDS.includes(message.kind)) {
    const today = await db.$count(
      t.messages,
      and(
        eq(t.messages.phone, message.phone),
        inArray(t.messages.kind, VISITOR_KINDS),
        gt(t.messages.createdAt, sql`now() - interval '1 day'`),
        // Not the ones held back here: they never went out.
        or(ne(t.messages.status, "recorded"), isNull(t.messages.error)),
      ),
    );
    isOverLimit = today >= MAX_VISITOR_TEXTS_PER_DAY;
  }
  await db
    .insert(t.messages)
    .values({
      ...message,
      ...(isOverLimit
        ? {
            status: "recorded" as const,
            error: "This number already got its limit of texts for one day.",
          }
        : {}),
    })
    .onConflictDoNothing();
}
