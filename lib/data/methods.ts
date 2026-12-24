import type { DataSource } from "./source";

/** Who may call each method over the network. The API route refuses "owner" methods without a login. */
export const ACCESS = {
  getServices: "public",
  getBarbers: "public",
  getBarber: "public",
  getReviews: "public",
  getAvailability: "public",
  createBooking: "public",
  getBooking: "public",
  rescheduleBooking: "public",
  cancelBooking: "public",
  getQueue: "public",
  joinQueue: "public",
  removeFromQueue: "public",
  joinWaitlist: "public",
  getSettings: "public",
  saveService: "owner",
  deleteService: "owner",
  listAppointments: "owner",
  updateBookingStatus: "owner",
  getBarberStats: "owner",
  listClients: "owner",
  setClientBlocked: "owner",
  setClientNote: "owner",
  serveWalkIn: "owner",
  updateSettings: "owner",
  listTimeOff: "owner",
  previewTimeOff: "owner",
  addTimeOff: "owner",
  removeTimeOff: "owner",
  getAttention: "owner",
  listMessages: "owner",
  retryMessage: "owner",
} as const satisfies Record<keyof DataSource, "public" | "owner">;

export type Method = keyof typeof ACCESS;
export const isMethod = (name: string): name is Method =>
  Object.hasOwn(ACCESS, name);
