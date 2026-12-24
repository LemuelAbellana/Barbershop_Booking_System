"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Barber, Service } from "@/lib/types";
import { DeleteService } from "./DeleteService";
import { ServiceForm } from "./ServiceForm";

interface ServiceDialogProps {
  /** `null` is closed, "new" adds a service, a service edits it. */
  target: Service | "new" | null;
  barbers: Barber[];
  canRequireDeposit: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function ServiceDialog({
  target,
  barbers,
  canRequireDeposit,
  onClose,
  onSaved,
}: ServiceDialogProps) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        {target ? (
          <ServiceForm
            service={target === "new" ? undefined : target}
            barbers={barbers}
            canRequireDeposit={canRequireDeposit}
            onClose={onClose}
            onSaved={onSaved}
          />
        ) : null}
        {target && target !== "new" ? (
          <DeleteService
            service={target}
            onDeleted={() => {
              onSaved();
              onClose();
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
