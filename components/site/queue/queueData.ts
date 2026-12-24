import { data } from "@/lib/data";

// The visitor's own queue entry, so a refresh still shows "You're in the queue" and a way out.
const KEY = "dg-queue-entry";

export const rememberEntry = (id: string) => localStorage.setItem(KEY, id);
export const forgetEntry = () => localStorage.removeItem(KEY);

/** Browser only: reads the queue and which entry, if any, belongs to this visitor. */
export async function loadQueue() {
  const stored = localStorage.getItem(KEY);
  // Sent only when there is one: every other id comes back masked.
  const queue = await (stored ? data.getQueue(stored) : data.getQueue());
  const mineId = queue.entries.find((e) => e.id === stored)?.id ?? null;
  if (stored && !mineId) forgetEntry();
  return { ...queue, mineId };
}
