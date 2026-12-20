import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionProps {
  id?: string;
  /** Id of the heading inside, so the section is a named landmark. */
  labelledBy: string;
  tone?: "default" | "inverted";
  className?: string;
  children: ReactNode;
}

/** One page section: full-width band, centred content. `data-animate="section"` is the wrapper point for scroll entrances. */
export function Section({
  id,
  labelledBy,
  tone = "default",
  className,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-animate="section"
      className={cn(
        "scroll-mt-4 py-16 md:py-24",
        tone === "inverted" && "bg-foreground text-background",
        className,
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {children}
      </div>
    </section>
  );
}
