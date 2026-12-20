import { StarIcon } from "lucide-react";

import { formatDate } from "@/lib/format";
import type { Review } from "@/lib/types";

/** Plain bordered block, no fill, so it works on both the page and the inverted band. */
export function ReviewCard({ review }: { review: Review }) {
  return (
    <figure
      data-animate="card"
      className="flex w-full flex-col gap-4 rounded-xl border border-current/30 p-6"
    >
      <p
        role="img"
        aria-label={`${review.rating} out of 5 stars`}
        className="flex gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <StarIcon
            key={n}
            aria-hidden
            className={
              n <= review.rating ? "size-5 fill-current" : "size-5 opacity-40"
            }
          />
        ))}
      </p>
      <blockquote className="text-lg leading-snug">{review.text}</blockquote>
      <figcaption className="mt-auto text-sm opacity-80">
        {review.author}, {formatDate(review.date)}
      </figcaption>
    </figure>
  );
}
