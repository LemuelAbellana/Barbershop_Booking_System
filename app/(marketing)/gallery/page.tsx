import type { Metadata } from "next";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { PageHeader } from "@/components/site/PageHeader";

export const metadata: Metadata = { title: "Gallery" };

export default function GalleryPage() {
  return (
    <MotionRoot>
      <PageHeader title="Gallery">
        Recent cuts from the shop. Select a photo to see it larger.
      </PageHeader>
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
        <GalleryGrid />
      </div>
    </MotionRoot>
  );
}
