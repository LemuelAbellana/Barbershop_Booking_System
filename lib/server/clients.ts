import { and, count, eq, max } from "drizzle-orm";
import { z } from "zod";

import type { DataSource } from "@/lib/data/source";
import { type Client, clientNoteSchema } from "@/lib/types";
import { type Ctx, notFound, parse } from "./context";
import type { Db } from "./db/client";
import * as t from "./db/schema";

type Methods = Pick<
  DataSource,
  "listClients" | "setClientBlocked" | "setClientNote"
>;

async function loadClients(db: Db, id?: string): Promise<Client[]> {
  const rows = await db
    .select({
      client: t.clients,
      visits: count(t.bookings.id),
      lastVisit: max(t.bookings.date),
    })
    .from(t.clients)
    .leftJoin(
      t.bookings,
      and(eq(t.bookings.clientId, t.clients.id), eq(t.bookings.status, "done")),
    )
    .where(id === undefined ? undefined : eq(t.clients.id, id))
    .groupBy(t.clients.id);
  return rows.map(({ client, visits, lastVisit }) => ({
    id: client.id,
    name: client.name,
    phone: client.phone,
    isBlocked: client.blockedBy !== null,
    visits,
    ...(client.email ? { email: client.email } : {}),
    ...(client.note ? { note: client.note } : {}),
    ...(client.blockedBy ? { blockedBy: client.blockedBy } : {}),
    ...(lastVisit ? { lastVisit } : {}),
  }));
}

export function clientMethods({ db }: Ctx): Methods {
  async function update(
    id: string,
    change: Partial<typeof t.clients.$inferInsert>,
  ): Promise<Client> {
    const clientId = parse(z.string().max(100), id);
    await db.update(t.clients).set(change).where(eq(t.clients.id, clientId));
    const [client] = await loadClients(db, clientId);
    if (!client) throw notFound("client");
    return client;
  }

  return {
    listClients: async () =>
      (await loadClients(db)).sort((a, b) => a.name.localeCompare(b.name)),
    setClientBlocked: async (id, blocked) =>
      update(id, { blockedBy: parse(z.boolean(), blocked) ? "owner" : null }),
    setClientNote: async (id, note) =>
      update(id, { note: parse(clientNoteSchema, note) || null }),
  };
}
