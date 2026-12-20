import { StarIcon } from "lucide-react";

import { formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RatingSummaryProps {
  rating: number;
  count: number;
  className?: string;
}

export function RatingSummary({
  rating,
  count,
  className,
}: RatingSummaryProps) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-1.5 tabular-nums",
        className,
      )}
    >
      <StarIcon aria-hidden className="size-4 fill-current" />
      <span className="font-semibold">{formatRating(rating)}</span>
      <span className="opacity-80">({count} reviews)</span>
    </p>
  );
}
