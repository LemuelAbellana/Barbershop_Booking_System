import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingFlow } from "@/components/booking/BookingFlow";
import { ListSkeleton } from "@/components/booking/StateMessage";
import { StepProgress } from "@/components/booking/StepProgress";
import { stepLabel } from "@/components/booking/params";

// The "Step N of 4" title is set in BookingFlow: the steps change the URL without a new request.
export const metadata: Metadata = { title: "Book a haircut" };

export default function BookPage() {
  return (
    <Suspense
      // Same layout and heading as step 1 of BookingFlow, so the title paints with the server HTML and nothing shifts.
      fallback={
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-44 lg:pb-12">
          <StepProgress current={1} hrefFor={() => "/book"} />
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
            <div className="min-w-0">
              <h1 className="mb-5 text-2xl sm:text-3xl">{stepLabel(1)}</h1>
              <ListSkeleton />
            </div>
          </div>
        </div>
      }
    >
      <BookingFlow />
    </Suspense>
  );
}
