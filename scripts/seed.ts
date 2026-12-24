import { getDb } from "@/lib/server/db/client";
import { seedCatalog, seedDemo } from "@/lib/server/db/seed";

/** Demo clients belong in the database on this computer, never in the shop's real one. */
function isLocalDatabase() {
  const url = process.env.DATABASE_URL ?? "";
  return (
    URL.canParse(url) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)
  );
}

async function main() {
  const isDemo = process.argv.includes("--demo");
  // The demo phone numbers may belong to real people, so demo data and a live SMS account never mix.
  if (isDemo && process.env.SEMAPHORE_API_KEY)
    throw new Error("Refusing to add demo clients while texts are live.");
  if (isDemo && !isLocalDatabase())
    throw new Error(
      "Refusing to add demo clients: DATABASE_URL is not a database on this computer.",
    );
  await seedCatalog(getDb());
  if (isDemo) await seedDemo(getDb(), new Date());
  console.warn(isDemo ? "Shop and demo data added." : "Shop data added.");
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
