import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import type { Db } from "./client";
import * as schema from "./schema";
import { seedCatalog } from "./seed";

const MIGRATIONS = "drizzle";
const CACHE = "node_modules/.cache/test-db";
const extensions = { btree_gist };

/** An empty database with all migrations, kept as a file: loading it is ten times faster than building it. */
async function snapshot(): Promise<Blob> {
  const hash = createHash("sha256");
  for (const file of readdirSync(MIGRATIONS).sort())
    if (file.endsWith(".sql"))
      hash.update(readFileSync(`${MIGRATIONS}/${file}`));
  const path = `${CACHE}/${hash.digest("hex").slice(0, 16)}.tar`;
  if (!existsSync(path)) {
    const pg = new PGlite({ extensions });
    await migrate(drizzle(pg), { migrationsFolder: MIGRATIONS });
    const dump = await pg.dumpDataDir("none");
    await pg.close();
    mkdirSync(CACHE, { recursive: true });
    // Renamed into place, so a test file starting now never reads half a snapshot.
    const draft = `${path}.${process.pid}`;
    writeFileSync(draft, Buffer.from(await dump.arrayBuffer()));
    renameSync(draft, path);
  }
  return new Blob([readFileSync(path)]);
}

/**
 * In-memory Postgres with the real migrations and the shop's services and barbers. Tests only.
 * Make one per file in `beforeAll`, and call `resetTestDb` in `beforeEach`.
 */
export async function createTestDb(): Promise<Db> {
  const pg = new PGlite({ loadDataDir: await snapshot(), extensions });
  const db = drizzle(pg, { schema });
  await seedCatalog(db);
  return db;
}

/** Back to a new shop: catalog and settings only. */
export async function resetTestDb(db: Db) {
  await db.execute(
    sql`truncate bookings, clients, messages, waitlist, time_off, queue_entries, rate_limits, services, barbers, reviews, settings restart identity cascade`,
  );
  await seedCatalog(db);
}
