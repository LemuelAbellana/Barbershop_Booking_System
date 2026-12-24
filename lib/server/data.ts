import type { DataSource } from "@/lib/data/source";
import { attentionMethods } from "./attention";
import { bookingMethods } from "./bookings";
import { clientMethods } from "./clients";
import type { Ctx } from "./context";
import { getDb } from "./db/client";
import { queueMethods } from "./queue";
import { shopMethods } from "./shop";
import { messageMethods } from "./sms";
import { timeOffMethods } from "./timeOff";
import { waitlistMethods } from "./waitlist";

export function createServerSource(ctx: Ctx): DataSource {
  return {
    ...shopMethods(ctx),
    ...bookingMethods(ctx),
    ...waitlistMethods(ctx),
    ...queueMethods(ctx),
    ...clientMethods(ctx),
    ...timeOffMethods(ctx),
    ...attentionMethods(ctx),
    ...messageMethods(ctx),
  };
}

export const serverCtx = (isOwner = false): Ctx => ({
  db: getDb(),
  now: () => new Date(),
  isOwner,
});

/** For server components: the public view of the shop, without a network call. */
export const getServerData = () => createServerSource(serverCtx());
