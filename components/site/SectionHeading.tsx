import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  id: string;
  /** A link or button shown beside the heading from tablet up, below it on phones. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function SectionHeading({
  id,
  action,
  className,
  children,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-12",
        className,
      )}
    >
      <h2
        id={id}
        data-animate="heading"
        className="text-4xl leading-[0.95] sm:text-5xl md:text-6xl"
      >
        {children}
      </h2>
      {action}
    </div>
  );
}
