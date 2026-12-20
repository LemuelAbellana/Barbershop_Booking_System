import { useCallback, useState } from "react";

import { data } from "@/lib/data";
import { toShopDate } from "@/lib/format";
import { DAYS_AHEAD } from "./availability";
import { useLoad } from "@/components/data/useLoad";

/**
 * Days for one service with any barber. Narrow to a barber with `forBarber`.
 * `excludeBookingId` frees the slot of a booking that is being moved.
 */
export function useAvailability(
  serviceId: string | undefined,
  excludeBookingId?: string,
) {
  const [from] = useState(() => toShopDate(new Date()));
  const load = useCallback(
    () =>
      serviceId
        ? data.getAvailability({
            serviceId,
            barberId: "any",
            from,
            days: DAYS_AHEAD,
            ...(excludeBookingId ? { excludeBookingId } : {}),
          })
        : Promise.resolve([]),
    [serviceId, excludeBookingId, from],
  );
  return useLoad(load);
}
