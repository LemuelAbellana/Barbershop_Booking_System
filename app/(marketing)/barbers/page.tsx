import type { Metadata } from "next";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { BarberCard } from "@/components/site/BarberCard";
import { PageHeader } from "@/components/site/PageHeader";
import { getSiteData } from "@/components/site/siteData";

export const metadata: Metadata = { title: "Barbers" };

export default async function BarbersPage() {
  const { barbers } = await getSiteData();

  return (
    <MotionRoot>
      <PageHeader title="Barbers">
        Choose a barber, or pick any available barber when you book.
      </PageHeader>
      <ul
        data-animate="list"
        className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-4 pb-16 sm:px-6 md:pb-24 lg:grid-cols-4 lg:gap-x-8 lg:px-8"
      >
        {barbers.map((barber) => (
          <li key={barber.id}>
            <BarberCard barber={barber} />
          </li>
        ))}
      </ul>
    </MotionRoot>
  );
}
