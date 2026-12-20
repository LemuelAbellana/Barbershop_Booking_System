import { detailsSchema, type Details } from "@/lib/types";

const KEY = "daily-grind:saved-details";

export function readSavedDetails(): Partial<Details> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? detailsSchema.partial().parse(JSON.parse(raw)) : {};
  } catch (error) {
    console.warn("Ignoring unreadable saved details.", error);
    return {};
  }
}

export function saveDetails(
  details: Pick<Details, "fullName" | "phone" | "email">,
) {
  window.localStorage.setItem(KEY, JSON.stringify(details));
}
