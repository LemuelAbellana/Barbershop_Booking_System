import { drizzle } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";

import * as schema from "./schema";

/** The database or an open transaction. Production uses Postgres, tests use PGlite (Postgres in memory). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

function connect(): Db {
  const url = process.env.DATABASE_URL;
  if (!url)
    throw new Error("DATABASE_URL is not set. Run `npm run setup` first.");
  // prepare: false also works behind the connection poolers that hosted Postgres uses.
  const sql = postgres(url, {
    max: 10,
    prepare: false,
    connect_timeout: 10,
    onnotice: () => {},
    connection: { statement_timeout: 10_000 },
  });
  return drizzle(sql, { schema });
}

// Kept on globalThis so a dev reload reuses the connection instead of opening another pool.
const store = globalThis as typeof globalThis & { shopDb?: Db };

export const getDb = (): Db => (store.shopDb ??= connect());

/** True when Postgres refused a booking because it overlaps another one for that barber. */
export function isOverlapError(error: unknown): boolean {
  for (let e = error; e instanceof Error; e = e.cause)
    if ("code" in e && e.code === "23P01") return true;
  return false;
}
