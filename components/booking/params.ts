import { bookingParamsSchema, type BookingParams } from "@/lib/types";

export const STEPS = [
  { n: 1, short: "Service", title: "Choose service" },
  { n: 2, short: "Barber", title: "Choose barber" },
  { n: 3, short: "Time", title: "Pick date and time" },
  { n: 4, short: "Details", title: "Your details" },
] as const;

export type StepNumber = (typeof STEPS)[number]["n"];

const isStep = (n: number): n is StepNumber =>
  Number.isInteger(n) && n >= 1 && n <= 4;

export interface BookingState extends BookingParams {
  /** Only ever lower than the step the choices allow: it lets a finished step be reopened. */
  step?: StepNumber;
}

export function parseBookingParams(search: URLSearchParams): BookingState {
  const params = bookingParamsSchema.parse(Object.fromEntries(search));
  const step = Number(search.get("step"));
  return isStep(step) ? { ...params, step } : params;
}

/** The first step whose choice is still missing. */
function derivedStep(p: BookingParams): StepNumber {
  if (!p.service) return 1;
  if (!p.barber) return 2;
  if (!p.date || !p.time) return 3;
  return 4;
}

export function currentStep(state: BookingState): StepNumber {
  const limit = derivedStep(state);
  return state.step && state.step < limit ? state.step : limit;
}

/** After step 1, a barber picked from a "Book with {name}" link skips step 2. */
export function stepAfterService(p: BookingParams): StepNumber {
  return p.barber && p.barber !== "any" ? 3 : 2;
}

export function bookingHref(p: BookingParams, step?: StepNumber): string {
  const query = new URLSearchParams();
  for (const key of ["service", "barber", "date", "time"] as const) {
    const value = p[key];
    if (value) query.set(key, value);
  }
  if (step && step < derivedStep(p)) query.set("step", String(step));
  const text = query.toString();
  return text ? `/book?${text}` : "/book";
}

export const stepTitle = (n: StepNumber) => STEPS.find((s) => s.n === n)?.title;

export const stepLabel = (n: StepNumber) =>
  `Step ${n} of ${STEPS.length} · ${stepTitle(n)}`;

export const previousStep = (n: StepNumber): StepNumber | undefined =>
  STEPS.find((s) => s.n === n - 1)?.n;
