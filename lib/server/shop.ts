import { and, desc, eq, inArray, like, sql } from "drizzle-orm";
import { z } from "zod";

import type { DataSource } from "@/lib/data/source";
import {
  onMenu,
  type Review,
  serviceInputSchema,
  settingsSchema,
} from "@/lib/types";
import {
  type Ctx,
  invalid,
  loadBarbers,
  loadServices,
  loadSettings,
  notFound,
  parse,
  toBarber,
  toService,
} from "./context";
import * as t from "./db/schema";

type Methods = Pick<
  DataSource,
  | "getServices"
  | "saveService"
  | "deleteService"
  | "getBarbers"
  | "getBarber"
  | "getReviews"
  | "getSettings"
  | "updateSettings"
>;

const toReview = ({
  barberId,
  ...row
}: typeof t.reviews.$inferSelect): Review => ({
  ...row,
  ...(barberId === null ? {} : { barberId }),
});

function uniqueSlug(name: string, taken: string[]): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "service";
  let id = slug;
  for (let n = 2; taken.includes(id); n++) id = `${slug}-${n}`;
  return id;
}

export function shopMethods({ db }: Ctx): Methods {
  return {
    getServices: () => loadServices(db),

    async saveService(input) {
      const { id, barberIds, ...fields } = parse(serviceInputSchema, input);
      return db.transaction(async (tx) => {
        const barbers = await loadBarbers(tx);
        if (barberIds.some((b) => !barbers.some((known) => known.id === b)))
          throw notFound("barber");
        const services = await loadServices(tx);
        const [row] =
          id === undefined
            ? await tx
                .insert(t.services)
                .values({
                  ...fields,
                  id: uniqueSlug(
                    fields.name,
                    services.map((s) => s.id),
                  ),
                })
                .returning()
            : await tx
                .update(t.services)
                .set(fields)
                .where(
                  and(eq(t.services.id, id), eq(t.services.isDeleted, false)),
                )
                .returning();
        if (!row) throw notFound("service");
        const others = sql`array_remove(${t.barbers.serviceIds}, ${row.id})`;
        await tx.update(t.barbers).set({
          serviceIds: sql`case when ${inArray(t.barbers.id, barberIds)} then array_append(${others}, ${row.id}) else ${others} end`,
        });
        return toService(row);
      });
    },

    async deleteService(rawId) {
      const id = parse(z.string().max(100), rawId);
      await db.transaction(async (tx) => {
        const menu = onMenu(await loadServices(tx));
        if (!menu.some((s) => s.id === id)) throw notFound("service");
        if (menu.length === 1) throw invalid("Keep at least one service.");
        await tx
          .update(t.services)
          .set({ isDeleted: true })
          .where(eq(t.services.id, id));
        // Nobody can book it any more, so a freed time is no news for them.
        await tx.delete(t.waitlist).where(eq(t.waitlist.serviceId, id));
        await tx
          .delete(t.messages)
          .where(
            and(
              eq(t.messages.kind, "waitlist"),
              eq(t.messages.status, "queued"),
              like(t.messages.body, `%/book?service=${id}&%`),
            ),
          );
      });
    },

    getBarbers: () => loadBarbers(db),
    async getBarber(slug) {
      const [row] = await db
        .select()
        .from(t.barbers)
        .where(eq(t.barbers.id, parse(z.string().max(100), slug)));
      return row ? toBarber(row) : null;
    },

    async getReviews() {
      const rows = await db
        .select()
        .from(t.reviews)
        .orderBy(desc(t.reviews.date), t.reviews.id);
      return rows.map(toReview);
    },

    getSettings: () => loadSettings(db),
    async updateSettings(patch) {
      const settings = parse(settingsSchema, {
        ...(await loadSettings(db)),
        ...patch,
      });
      // The "we open on..." text on the public pages needs a next opening day.
      if (settings.hours.every((h) => "closed" in h))
        throw invalid("Keep at least one day open.");
      await db.update(t.settings).set(settings).where(eq(t.settings.id, 1));
      return settings;
    },
  };
}
