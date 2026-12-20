import type { QueueEntry, Service } from "@/lib/types";

/**
 * Minutes a new walk-in would wait. Same estimate as the mock source: half the time of everyone
 * ahead (two barbers work at once), rounded to 5. A real backend should send this figure instead.
 */
export function newcomerWait(queue: QueueEntry[], services: Service[]): number {
  const total = queue.reduce(
    (sum, entry) =>
      sum + (services.find((s) => s.id === entry.serviceId)?.durationMin ?? 30),
    0,
  );
  return Math.round(total / 2 / 5) * 5;
}

export function waitText(ahead: number, minutes: number): string {
  if (ahead === 0) return "No wait";
  return `${ahead} ahead · about ${minutes} min`;
}
