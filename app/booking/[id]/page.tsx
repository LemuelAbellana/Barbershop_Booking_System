import type { Metadata } from "next";
import { Suspense } from "react";

import { ManageBooking } from "@/components/booking/ManageBooking";
import { ListSkeleton } from "@/components/booking/StateMessage";

export const metadata: Metadata = {
  title: "Manage your booking",
  robots: { index: false },
};

async function ManageBookingById({
  params,
}: Pick<PageProps<"/booking/[id]">, "params">) {
  const { id } = await params;
  return <ManageBooking id={id} />;
}

export default function ManageBookingPage(props: PageProps<"/booking/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-4 py-8">
          <ListSkeleton rows={5} />
        </div>
      }
    >
      <ManageBookingById params={props.params} />
    </Suspense>
  );
}
