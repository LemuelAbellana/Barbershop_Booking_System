"use client";

import { data } from "@/lib/data";
import { useLoad } from "./useLoad";

const loadCatalog = async () => {
  const [services, barbers] = await Promise.all([
    data.getServices(),
    data.getBarbers(),
  ]);
  return { services, barbers };
};

/** Services and barbers, to turn the ids on bookings into names. */
export const useCatalog = () => useLoad(loadCatalog);
