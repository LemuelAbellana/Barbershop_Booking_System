"use client";

import { useSyncExternalStore } from "react";

import { toShopDate } from "@/lib/format";

const subscribe = () => () => {};

/** Today in the shop timezone, or "" until the browser has taken over (the clock can't be read while prerendering). */
export const useToday = () =>
  useSyncExternalStore(
    subscribe,
    () => toShopDate(new Date()),
    () => "",
  );
