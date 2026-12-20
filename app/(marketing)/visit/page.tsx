import type { Metadata } from "next";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { PageHeader } from "@/components/site/PageHeader";
import { VisitPanel } from "@/components/site/VisitPanel";
import { shop } from "@/config/shop";

export const metadata: Metadata = { title: "Visit" };

export default function VisitPage() {
  return (
    <MotionRoot>
      <PageHeader title="Visit">
        Walk in or book ahead. {shop.name} is at {shop.contact.address}.
      </PageHeader>
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
        <VisitPanel />
      </div>
    </MotionRoot>
  );
}
