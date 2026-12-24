import { toast } from "sonner";

export const messageOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "That didn't work. Check your connection and try again.";

export const toastError = (error: unknown) => toast.error(messageOf(error));
