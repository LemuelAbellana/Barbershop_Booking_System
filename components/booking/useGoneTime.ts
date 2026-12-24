import { useEffect, useState } from "react";

import { type BookingState, bookingHref } from "./params";

/**
 * A link or a stale tab can reach step 4 with a time that is gone: goes back to step 3.
 * True while the URL still holds that time, so the page can say why.
 */
export function useGoneTime(state: BookingState, isTimeGone: boolean) {
  const [goneTime, setGoneTime] = useState<string>();
  if (isTimeGone && goneTime !== state.time) setGoneTime(state.time);
  if (goneTime && state.time && state.time !== goneTime) setGoneTime(undefined);
  useEffect(() => {
    // The time stays in the URL, so a full day can still offer "same time with any barber".
    if (isTimeGone)
      window.history.replaceState(null, "", bookingHref(state, 3));
  });
  return goneTime !== undefined && goneTime === state.time;
}
