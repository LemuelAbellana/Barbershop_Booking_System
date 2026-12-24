import { notFound } from "next/navigation";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { LinkButton } from "./LinkButton";
import { PhotoPlaceholder } from "./PhotoPlaceholder";
import { RatingSummary } from "./RatingSummary";
import { ReviewCard } from "./ReviewCard";
import { ServiceRow } from "./ServiceRow";
import { getSiteData } from "./siteData";
import { WEEKDAY_NAMES } from "./weekdays";

/** Reads the slug itself, so the page can wrap it in Suspense and keep the rest of the route prerendered. */
export async function BarberProfile({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { barbers, services, reviews } = await getSiteData();
  const barber = barbers.find((b) => b.slug === slug);
  if (!barber) notFound();

  const offered = services.filter((s) => barber.serviceIds.includes(s.id));
  const barberReviews = reviews.filter((r) => r.barberId === barber.id);
  const daysOff = barber.daysOff.map((d) => WEEKDAY_NAMES[d]).join(", ");

  return (
    <MotionRoot>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:py-20 lg:px-8">
        <div className="grid gap-6 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <PhotoPlaceholder
            alt={`Portrait of ${barber.name} (placeholder photo)`}
            ratio="4 / 3"
            className="grayscale md:aspect-4/5!"
          />
          <div className="flex flex-col items-start gap-4 md:gap-6">
            <h1
              data-animate="page-title"
              className="text-6xl leading-[0.9] md:text-8xl"
            >
              {barber.name}
            </h1>
            <p className="text-xl">{barber.specialty}</p>
            <RatingSummary
              rating={barber.rating}
              count={barber.reviewCount}
              className="text-lg"
            />
            <p className="max-w-prose text-lg text-muted-foreground">
              {barber.bio}
            </p>
            {daysOff ? (
              <p className="text-muted-foreground">Day off: {daysOff}.</p>
            ) : null}
            <LinkButton href={`/book?barber=${barber.id}`}>
              Book with {barber.name}
            </LinkButton>
          </div>
        </div>

        <section aria-labelledby="barber-services" className="mt-16 md:mt-24">
          <h2 id="barber-services" className="mb-6 text-3xl md:text-4xl">
            What {barber.name} cuts
          </h2>
          <div className="border-t">
            {offered.map((service) => (
              <ServiceRow
                key={service.id}
                service={service}
                barberId={barber.id}
              />
            ))}
          </div>
        </section>

        {barberReviews.length > 0 ? (
          <section aria-labelledby="barber-reviews" className="mt-16 md:mt-24">
            <h2 id="barber-reviews" className="mb-6 text-3xl md:text-4xl">
              Reviews for {barber.name}
            </h2>
            <ul className="grid gap-4 md:grid-cols-3">
              {barberReviews.map((review) => (
                <li key={review.id} className="flex">
                  <ReviewCard review={review} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </MotionRoot>
  );
}
