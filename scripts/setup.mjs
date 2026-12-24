// First-time setup for development: private settings file, local database, tables, demo data. Safe to run again.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

const FILE = ".env.local";
const run = (command, args) =>
  execFileSync(command, args, { stdio: "inherit" });

if (!existsSync(FILE)) {
  writeFileSync(
    FILE,
    [
      "# Database. The value below is the local one from compose.yaml.",
      "DATABASE_URL=postgres://shop:shop@127.0.0.1:54329/shop",
      "# The real website address, used in the links we text. Texts only go out when this is set.",
      "SITE_URL=",
      "# Password for /admin. Change it to anything you like.",
      `ADMIN_PASSWORD=${randomBytes(9).toString("base64url")}`,
      "# Signs the admin login. Keep it secret, and use a new one for the live site.",
      `SESSION_SECRET=${randomBytes(32).toString("base64url")}`,
      "# Lets an outside timer call /api/cron. Only needed on hosts without a long-running server.",
      `CRON_SECRET=${randomBytes(24).toString("base64url")}`,
      "# Real text messages (semaphore.co). Leave empty to only record texts.",
      "SEMAPHORE_API_KEY=",
      "SEMAPHORE_SENDER_NAME=",
      "",
    ].join("\n"),
    { mode: 0o600 },
  );
  console.log(`Created ${FILE}. Your admin password is in it.`);
}
run("docker", ["compose", "up", "-d", "--wait"]);
run("npm", ["run", "db:migrate"]);
run("npm", ["run", "db:seed", "--", "--demo"]);
console.log("Ready. Start the app with: npm run dev");
