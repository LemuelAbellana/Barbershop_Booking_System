"use client";

import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { data } from "@/lib/data";
import type { Service } from "@/lib/types";
import { toastError } from "./toastError";

/** A button that asks first. */
export function DeleteService({
  service,
  onDeleted,
}: {
  service: Service;
  onDeleted: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function remove() {
    setIsDeleting(true);
    try {
      await data.deleteService(service.id);
      toast.success(`${service.name} deleted.`);
      onDeleted();
    } catch (error) {
      toastError(error);
      setIsDeleting(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" className="h-11" />}>
        <Trash2Icon aria-hidden data-icon="inline-start" />
        Delete service
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {service.name}?</DialogTitle>
          <DialogDescription>
            Nobody can book it any more, and people on a waitlist for it are
            taken off. Bookings already made stay as they are.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" className="h-11 border-input" />}
          >
            Keep service
          </DialogClose>
          <Button className="h-11" disabled={isDeleting} onClick={remove}>
            {isDeleting ? "Deleting..." : "Delete service"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
