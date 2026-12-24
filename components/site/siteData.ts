import { cacheLife, cacheTag } from "next/cache";

import { toShopDate } from "@/lib/format";
import { getServerData } from "@/lib/server/data";
import { onMenu } from "@/lib/types";

/** Days the "Open now" badge looks ahead for days the owner took off. */
const LOOKAHEAD_DAYS = 14;

/** What the public pages show, read on the server. The "shop" tag lets an owner's change clear it. */
export async function getSiteData() {
  "use cache";
  cacheTag("shop");
  cacheLife("hours");
  const server = getServerData();
  const [allServices, barbers, reviews, settings] = await Promise.all([
    server.getServices(),
    server.getBarbers(),
    server.getReviews(),
    server.getSettings(),
  ]);
  const services = onMenu(allServices);
  // Time off is owner-only, but a public day of availability says "closed" when the whole shop is off.
  const [anyService] = services;
  const days = anyService
    ? await server.getAvailability({
        serviceId: anyService.id,
        barberId: "any",
        from: toShopDate(new Date()),
        days: LOOKAHEAD_DAYS,
      })
    : [];
  const opening = {
    hours: settings.hours,
    closedDates: days.filter((d) => d.status === "closed").map((d) => d.date),
  };
  return { services, barbers, reviews, settings, opening };
}
