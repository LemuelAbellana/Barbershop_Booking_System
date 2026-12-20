import { formatTime, minutesOf, timeOf } from "@/lib/format";
import type { Booking } from "@/lib/types";

/** "10:00 AM - 10:30 AM" */
export const timeRange = (b: Pick<Booking, "time" | "durationMin">) =>
  `${formatTime(b.time)} - ${formatTime(timeOf(minutesOf(b.time) + b.durationMin))}`;
