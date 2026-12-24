"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { BookingError, data } from "@/lib/data";
import type { Details } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DetailsForm } from "./DetailsForm";
import { clearDraft } from "./saved-details";

interface DetailsStepProps {
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  /** Step 3 with this time cleared, for when the time was taken. */
  pickAnotherTimeHref: string;
  /** Reloads the times, so the taken one is not offered again. */
  onSlotTaken: () => void;
}

export function DetailsStep({
  serviceId,
  barberId,
  date,
  time,
  pickAnotherTimeHref,
  onSlotTaken,
}: DetailsStepProps) {
  const router = useRouter();
  const [problem, setProblem] = useState<BookingError | Error>();
  const [isLocked, setIsLocked] = useState(false);

  const submit = async (details: Details) => {
    setProblem(undefined);
    try {
      const booking = await data.createBooking({
        serviceId,
        barberId,
        date,
        time,
        ...details,
      });
      setIsLocked(true);
      clearDraft();
      router.replace(`/book/confirmed?id=${booking.id}`);
    } catch (error) {
      setProblem(
        error instanceof Error
          ? error
          : new Error("We couldn't book that. Try again or call the shop."),
      );
    }
  };

  const linkClass = cn(
    buttonVariants({ variant: "outline" }),
    "h-11 border-input px-4",
  );
  return (
    <DetailsForm
      onSubmit={submit}
      isLocked={isLocked}
      problem={
        problem ? (
          <div
            role="alert"
            className="grid gap-3 rounded-xl border border-foreground p-4"
          >
            <p className="font-medium">{problem.message}</p>
            <div className="flex flex-wrap gap-2">
              {problem instanceof BookingError &&
              problem.code === "slot-taken" ? (
                <Link
                  href={pickAnotherTimeHref}
                  onClick={onSlotTaken}
                  className={linkClass}
                >
                  Pick another time
                </Link>
              ) : (
                <a href={shop.contact.phoneHref} className={linkClass}>
                  Call {shop.contact.phone}
                </a>
              )}
            </div>
          </div>
        ) : null
      }
    />
  );
}
