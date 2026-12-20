import { cacheLife } from "next/cache";

import { data } from "@/lib/data";

/**
 * Services, barbers and reviews for the public pages. Cached because the mock source waits on a timer
 * and reads today's date, and Cache Components will not prerender a page that does either uncached.
 */
export async function getSiteData() {
  "use cache";
  cacheLife("hours");
  const [services, barbers, reviews] = await Promise.all([
    data.getServices(),
    data.getBarbers(),
    data.getReviews(),
  ]);
  return { services, barbers, reviews };
}
