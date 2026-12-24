"use client";

import { LoaderCircleIcon } from "lucide-react";
import { useState } from "react";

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
import { shop } from "@/config/shop";
import { isFreeCancellation } from "@/lib/booking/slots";
import { data } from "@/lib/data";
import type { Booking } from "@/lib/types";
import { hourCount } from "./booking-status";
import { useCancellationHours } from "./useCancellationHours";

interface CancelDialogProps {
  booking: Booking;
  onCancelled: (booking: Booking) => void;
  /** Replaces the words about the cancellation window, which are for the client. */
  description?: string;
}

export function CancelDialog({
  booking,
  onCancelled,
  description,
}: CancelDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [problem, setProblem] = useState<string>();
  const hours = useCancellationHours();

  const cancel = async () => {
    setIsCancelling(true);
    setProblem(undefined);
    try {
      onCancelled(await data.cancelBooking(booking.id));
      setIsOpen(false);
    } catch (error) {
      setProblem(
        error instanceof Error
          ? error.message
          : "We couldn't cancel. Try again or call the shop.",
      );
    }
    setIsCancelling(false);
  };

  // Read when the dialog opens, so the answer matches the moment the client decides.
  const isFree = isOpen && isFreeCancellation(booking, new Date(), hours);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="h-12 border-input text-base" />
        }
      >
        Cancel booking
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this booking?</DialogTitle>
          <DialogDescription>
            {description ??
              (isFree
                ? `This booking is more than ${hourCount(hours)} away, so you can cancel for free.`
                : `This booking starts in less than ${hourCount(hours)}, so the free cancellation window has passed. You can still cancel here. Please also call ${shop.contact.phone}.`)}
          </DialogDescription>
        </DialogHeader>
        {problem ? (
          <p role="alert" className="text-sm font-medium">
            {problem}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" className="h-11 border-input" />}
          >
            Keep booking
          </DialogClose>
          <Button className="h-11" disabled={isCancelling} onClick={cancel}>
            {isCancelling ? (
              <LoaderCircleIcon aria-hidden className="animate-spin" />
            ) : null}
            Cancel booking
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
