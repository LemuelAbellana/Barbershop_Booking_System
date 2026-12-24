import { shop } from "@/config/shop";
import { minutesOf, toShopDate } from "@/lib/format";
import { barbers, services } from "./catalog";
import type { Db } from "./client";
import { seedFor } from "./demo";
import * as t from "./schema";

/** The shop's services, barbers, reviews and settings. Safe to run again: existing rows stay as they are. */
export async function seedCatalog(db: Db) {
  await db.insert(t.services).values(services).onConflictDoNothing();
  await db.insert(t.barbers).values(barbers).onConflictDoNothing();
  await db
    .insert(t.reviews)
    .values(seedFor(toShopDate(new Date())).reviews)
    .onConflictDoNothing();
  await db
    .insert(t.settings)
    .values({
      id: 1,
      hours: shop.hours,
      cancellationHours: shop.policies.cancellationHours,
      depositEnabled: shop.features.deposits,
    })
    .onConflictDoNothing();
}

/** Made-up clients, three weeks of bookings and a walk-in queue. For trying things out, never for the live shop. */
export async function seedDemo(db: Db, now: Date) {
  const today = toShopDate(now);
  const seed = seedFor(today);
  await db
    .insert(t.clients)
    .values(
      seed.clients.map((c) => ({
        ...c,
        blockedBy: c.isBlocked ? ("no-shows" as const) : null,
      })),
    )
    .onConflictDoNothing();
  await db
    .insert(t.bookings)
    .values(
      seed.bookings.map(({ time, createdAt, ...b }) => ({
        ...b,
        startMin: minutesOf(time),
        createdAt: new Date(createdAt),
      })),
    )
    .onConflictDoNothing();
  await db
    .insert(t.queueEntries)
    .values(
      seed.queue.map((e) => ({
        id: e.id,
        name: e.name,
        serviceId: e.serviceId,
        date: today,
      })),
    )
    .onConflictDoNothing();
}
