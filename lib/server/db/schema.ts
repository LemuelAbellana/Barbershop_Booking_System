import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

import type {
  BookingStatus,
  DayHours,
  MessageKind,
  MessageStatus,
  Service,
} from "@/lib/types";

// Dates are shop-local days and times are minutes after shop-local midnight, so "no overlap" is a plain number range.
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const services = pgTable("services", {
  id: text("id").primaryKey(),
  sort: serial("sort"),
  name: text("name").notNull(),
  category: text("category").$type<Service["category"]>().notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(),
  durationMin: integer("duration_min").notNull(),
  isPopular: boolean("is_popular").notNull(),
  depositRequired: boolean("deposit_required").notNull(),
  isDeleted: boolean("is_deleted").notNull().default(false),
});

export const barbers = pgTable("barbers", {
  id: text("id").primaryKey(),
  sort: serial("sort"),
  name: text("name").notNull(),
  specialty: text("specialty").notNull(),
  bio: text("bio").notNull(),
  rating: real("rating").notNull(),
  reviewCount: integer("review_count").notNull(),
  daysOff: integer("days_off").array().notNull(),
  lunchStart: text("lunch_start").notNull(),
  serviceIds: text("service_ids").array().notNull(),
});

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  author: text("author").notNull(),
  rating: integer("rating").notNull(),
  text: text("text").notNull(),
  date: date("date").notNull(),
  barberId: text("barber_id").references(() => barbers.id),
});

export const clients = pgTable("clients", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email"),
  note: text("note"),
  /** Who blocked the client. Null means not blocked. Only a "no-shows" block is lifted automatically. */
  blockedBy: text("blocked_by").$type<"owner" | "no-shows">(),
  createdAt: createdAt(),
});

// Migration 0001 adds the rule that one barber can't have two overlapping bookings (Drizzle can't express it).
export const bookings = pgTable(
  "bookings",
  {
    /** Unguessable: the id in the link is the client's only key to the booking. */
    id: text("id").primaryKey(),
    serviceId: text("service_id")
      .notNull()
      .references(() => services.id),
    barberId: text("barber_id")
      .notNull()
      .references(() => barbers.id),
    /** Null for a walk-in who left no number. */
    clientId: text("client_id").references(() => clients.id),
    date: date("date").notNull(),
    startMin: integer("start_min").notNull(),
    durationMin: integer("duration_min").notNull(),
    /** The booked length, kept while an early finish makes `durationMin` shorter. */
    bookedMin: integer("booked_min"),
    /** When a client was marked arrived, if that was on the day itself. */
    arrivedMin: integer("arrived_min"),
    price: integer("price").notNull(),
    status: text("status").$type<BookingStatus>().notNull(),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    index("bookings_date_idx").on(t.date),
    index("bookings_client_idx").on(t.clientId),
    check("bookings_duration_check", sql`${t.durationMin} > 0`),
  ],
);

export const queueEntries = pgTable("queue_entries", {
  id: text("id").primaryKey(),
  sort: serial("sort"),
  name: text("name").notNull(),
  phone: text("phone"),
  serviceId: text("service_id")
    .notNull()
    .references(() => services.id),
  /** Shop day the person joined. Older entries are ignored, then cleaned up. */
  date: date("date").notNull(),
  createdAt: createdAt(),
});

export const waitlist = pgTable(
  "waitlist",
  {
    id: serial("id").primaryKey(),
    serviceId: text("service_id")
      .notNull()
      .references(() => services.id),
    /** A barber id, or "any". */
    barberId: text("barber_id").notNull(),
    date: date("date").notNull(),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique("waitlist_once").on(t.date, t.phone, t.serviceId, t.barberId)],
);

export const timeOff = pgTable(
  "time_off",
  {
    id: serial("id").primaryKey(),
    /** Null closes the whole shop. */
    barberId: text("barber_id").references(() => barbers.id),
    date: date("date").notNull(),
    reason: text("reason"),
  },
  (t) => [unique("time_off_once").on(t.date, t.barberId).nullsNotDistinct()],
);

/** Every text goes in here in the same transaction as the change that caused it, then gets sent. */
export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    kind: text("kind").$type<MessageKind>().notNull(),
    phone: text("phone").notNull(),
    body: text("body").notNull(),
    status: text("status").$type<MessageStatus>().notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    /** The same event never texts someone twice. */
    dedupeKey: text("dedupe_key").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("messages_status_idx").on(t.status)],
);

/** One row, id 1. */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  hours: jsonb("hours").$type<DayHours[]>().notNull(),
  cancellationHours: integer("cancellation_hours").notNull(),
  depositEnabled: boolean("deposit_enabled").notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});
