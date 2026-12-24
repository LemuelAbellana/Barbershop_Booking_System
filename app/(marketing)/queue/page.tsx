import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { PageHeader } from "@/components/site/PageHeader";
import { QueueView } from "@/components/site/queue/QueueView";
import { getSiteData } from "@/components/site/siteData";
import { shop } from "@/config/shop";

export const metadata: Metadata = { title: "Walk-in queue" };

export default async function QueuePage() {
  if (!shop.features.walkInQueue) notFound();
  const { services, opening } = await getSiteData();

  return (
    <MotionRoot>
      <PageHeader title="Walk-in queue">
        No booking? Join the line from your phone, then come in when it is close
        to your turn.
      </PageHeader>
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
        <QueueView services={services} opening={opening} />
      </div>
    </MotionRoot>
  );
}
