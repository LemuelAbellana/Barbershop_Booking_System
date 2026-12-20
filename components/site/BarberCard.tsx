import Link from "next/link";

import type { Barber } from "@/lib/types";

import { LinkButton } from "./LinkButton";
import { PhotoPlaceholder } from "./PhotoPlaceholder";
import { RatingSummary } from "./RatingSummary";

/** The name links to the profile; its `after:` layer stretches the link over the card. The Book button sits above it. */
export function BarberCard({ barber }: { barber: Barber }) {
  return (
    <article data-animate="card" className="group relative flex flex-col gap-4">
      <PhotoPlaceholder
        alt={`Portrait of ${barber.name} (placeholder photo)`}
        ratio="4 / 5"
        className="grayscale"
      />
      <div className="flex flex-col gap-1">
        <h3 className="text-2xl">
          <Link
            href={`/barbers/${barber.slug}`}
            className="group-hover:underline after:absolute after:inset-0"
          >
            {barber.name}
          </Link>
        </h3>
        <p className="text-muted-foreground">{barber.specialty}</p>
        <RatingSummary rating={barber.rating} count={barber.reviewCount} />
      </div>
      <LinkButton
        href={`/book?barber=${barber.id}`}
        variant="outline"
        className="relative z-10 w-full"
      >
        Book with {barber.name}
      </LinkButton>
    </article>
  );
}
