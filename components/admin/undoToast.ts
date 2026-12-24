import { toast } from "sonner";

export const undoOptions = (onUndo: () => void) => ({
  duration: 8000,
  action: { label: "Undo", onClick: onUndo },
  classNames: { actionButton: "h-11! px-4!" },
});

const open = new Map<string, string | number>();

/** An older undo must not overwrite a newer change of the same booking. */
export function dropUndo(bookingId: string) {
  const id = open.get(bookingId);
  if (id !== undefined) toast.dismiss(id);
  open.delete(bookingId);
}

export function undoToast(
  bookingId: string,
  message: string,
  onUndo: () => void,
) {
  dropUndo(bookingId);
  open.set(bookingId, toast.success(message, undoOptions(onUndo)));
}
