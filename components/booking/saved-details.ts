import { z } from "zod";

import { detailsSchema, type Details } from "@/lib/types";

const KEY = "daily-grind:saved-details";
const DRAFT_KEY = "daily-grind:booking-draft";

// Loose on purpose: a half-typed number must survive.
const draftSchema = z
  .object({
    fullName: z.string(),
    phone: z.string(),
    email: z.string(),
    notes: z.string(),
  })
  .partial();

function read(
  storage: "localStorage" | "sessionStorage",
  key: string,
  schema: z.ZodType<Partial<Details>>,
): Partial<Details> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window[storage].getItem(key);
    return raw ? schema.parse(JSON.parse(raw)) : {};
  } catch (error) {
    console.warn("Ignoring unreadable saved details.", error);
    return {};
  }
}

export const readSavedDetails = () =>
  read("localStorage", KEY, detailsSchema.partial());

export function saveDetails(
  details: Pick<Details, "fullName" | "phone" | "email">,
) {
  window.localStorage.setItem(KEY, JSON.stringify(details));
}

/** What is typed in the form now: it survives going back to pick another time. */
export const readDraft = () => read("sessionStorage", DRAFT_KEY, draftSchema);
export const writeDraft = (details: Details) =>
  window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(details));
export const clearDraft = () => window.sessionStorage.removeItem(DRAFT_KEY);
