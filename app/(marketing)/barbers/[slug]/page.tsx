import type { Metadata } from "next";
import { Suspense } from "react";

import { BarberProfile } from "@/components/site/BarberProfile";
import { getSiteData } from "@/components/site/siteData";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateStaticParams() {
  const { barbers } = await getSiteData();
  return barbers.map((barber) => ({ slug: barber.slug }));
}

export async function generateMetadata(
  props: PageProps<"/barbers/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const { barbers } = await getSiteData();
  const barber = barbers.find((b) => b.slug === slug);
  return { title: barber ? barber.name : "Barber not found" };
}

export default function BarberPage(props: PageProps<"/barbers/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[0.8fr_1.2fr] md:py-20 lg:px-8">
          <Skeleton className="aspect-[4/5] w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <BarberProfile params={props.params} />
    </Suspense>
  );
}
