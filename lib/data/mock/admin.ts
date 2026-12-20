import {
  type Client,
  type QueueEntry,
  type Service,
  clientNoteSchema,
  newWaitlistSchema,
  newWalkInSchema,
  serviceInputSchema,
  settingsSchema,
} from "@/lib/types";
import type { DataSource } from "../source";
import {
  type Context,
  findClient,
  findService,
  invalid,
  randomId,
  withStats,
} from "./context";
import { withWaits } from "./seed";
import { upsert } from "./store";

type AdminMethods = Pick<
  DataSource,
  | "getServices"
  | "saveService"
  | "listClients"
  | "setClientBlocked"
  | "setClientNote"
  | "getQueue"
  | "joinQueue"
  | "removeFromQueue"
  | "joinWaitlist"
  | "getSettings"
  | "updateSettings"
>;

export function adminMethods({ read, write }: Context): AdminMethods {
  return {
    getServices: () => read((s) => s.services),
    saveService: (input) =>
      write((s, overlay) => {
        const parsed = serviceInputSchema.safeParse(input);
        if (!parsed.success) {
          throw invalid(
            parsed.error.issues[0]?.message ?? "Check the service details.",
          );
        }
        const slug = parsed.data.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        const service: Service = {
          ...parsed.data,
          id: parsed.data.id ?? `${slug}-${s.services.length + 1}`,
        };
        overlay.services = upsert(overlay.services, service);
        return service;
      }),

    listClients: () =>
      read((s) =>
        s.clients
          .map((c) => withStats(s, c))
          .sort((a, b) => a.name.localeCompare(b.name)),
      ),
    setClientBlocked: (id, blocked) =>
      write((s, overlay) => {
        const updated: Client = { ...findClient(s, id), isBlocked: blocked };
        overlay.clients = upsert(overlay.clients, updated);
        return withStats(s, updated);
      }),
    setClientNote: (id, note) =>
      write((s, overlay) => {
        const parsed = clientNoteSchema.safeParse(note);
        if (!parsed.success) {
          throw invalid(parsed.error.issues[0]?.message ?? "Check the note.");
        }
        const updated: Client = {
          ...findClient(s, id),
          note: parsed.data || undefined,
        };
        overlay.clients = upsert(overlay.clients, updated);
        return withStats(s, updated);
      }),

    getQueue: () => read((s) => withWaits(s.queue, s.services)),
    joinQueue: (input) =>
      write((s, overlay) => {
        const parsed = newWalkInSchema.safeParse(input);
        if (!parsed.success) {
          throw invalid(
            parsed.error.issues[0]?.message ?? "Check the walk-in details.",
          );
        }
        findService(s, parsed.data.serviceId);
        const entry: QueueEntry = {
          id: randomId("q-"),
          ...parsed.data,
          barberId: "any",
          estimatedWaitMin: 0,
        };
        overlay.queue = withWaits([...s.queue, entry], s.services);
        return overlay.queue.at(-1) ?? entry;
      }),
    removeFromQueue: (id) =>
      write((s, overlay) => {
        overlay.queue = withWaits(
          s.queue.filter((e) => e.id !== id),
          s.services,
        );
      }),
    joinWaitlist: (input) =>
      write((_s, overlay) => {
        const parsed = newWaitlistSchema.safeParse(input);
        if (!parsed.success) {
          throw invalid(
            parsed.error.issues[0]?.message ??
              "Check your details and try again.",
          );
        }
        overlay.waitlist = [...overlay.waitlist, parsed.data];
      }),

    getSettings: () => read((s) => s.settings),
    updateSettings: (patch) =>
      write((s, overlay) => {
        const parsed = settingsSchema.safeParse({ ...s.settings, ...patch });
        if (!parsed.success) {
          throw invalid(
            parsed.error.issues[0]?.message ?? "Check the settings.",
          );
        }
        overlay.settings = parsed.data;
        return parsed.data;
      }),
  };
}
