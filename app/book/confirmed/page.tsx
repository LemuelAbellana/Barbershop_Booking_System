import type { Metadata } from "next";
import { Suspense } from "react";

import { ConfirmedView } from "@/components/booking/ConfirmedView";
import { ListSkeleton } from "@/components/booking/StateMessage";

export const metadata: Metadata = {
  title: "Booking confirmed",
  robots: { index: false },
};

export default function ConfirmedPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-4 py-8">
          <ListSkeleton rows={5} />
        </div>
      }
    >
      <ConfirmedView />
    </Suspense>
  );
}
