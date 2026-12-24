import type { Metadata } from "next";
import Link from "next/link";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { BarberCard } from "@/components/site/BarberCard";
import { GalleryStrip } from "@/components/site/GalleryStrip";
import { LinkButton } from "@/components/site/LinkButton";
import { OpenNowBadge } from "@/components/site/OpenNowBadge";
import { PhotoPlaceholder } from "@/components/site/PhotoPlaceholder";
import { RatingSummary } from "@/components/site/RatingSummary";
import { ReviewCard } from "@/components/site/ReviewCard";
import { Section } from "@/components/site/Section";
import { SectionHeading } from "@/components/site/SectionHeading";
import { ServiceRow } from "@/components/site/ServiceRow";
import { getSiteData } from "@/components/site/siteData";
import { VisitPanel } from "@/components/site/VisitPanel";
import { shop } from "@/config/shop";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: `${shop.name} · ${shop.tagline}` },
};

const PROMISES = [
  "A text confirms your booking, with a link to change or cancel.",
  "We remind you the day before.",
  "No account needed.",
];

export default async function HomePage() {
  const { services, barbers, reviews, opening } = await getSiteData();
  const popular = services.filter((s) => s.isPopular);
  const preview = (popular.length >= 4 ? popular : services).slice(0, 6);
  // "Cuts from" means a haircut, not the cheapest extra on the menu.
  const cuts = services.filter((s) => s.category === "Haircuts");
  const fromPrice = Math.min(
    ...(cuts.length > 0 ? cuts : services).map((s) => s.price),
  );
  const reviewCount = barbers.reduce((sum, b) => sum + b.reviewCount, 0);
  const averageRating =
    barbers.reduce((sum, b) => sum + b.rating * b.reviewCount, 0) / reviewCount;

  return (
    <MotionRoot>
      <section
        aria-labelledby="hero-title"
        className="mx-auto grid w-full max-w-6xl gap-10 overflow-hidden px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8"
      >
        <div className="flex flex-col items-start gap-6">
          <OpenNowBadge {...opening} className="lg:hidden" />
          <h1
            id="hero-title"
            aria-label={shop.name}
            className="text-[clamp(4rem,17vw,6rem)] leading-[0.85]"
          >
            {shop.name.split(" ").map((word, w) => (
              <span key={word} aria-hidden className="block">
                {[...word].map((char, c) => (
                  <span
                    key={c}
                    className="hero-rise inline-block"
                    style={{ animationDelay: `${(w * 6 + c) * 25}ms` }}
                  >
                    {char}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p
            className="hero-rise max-w-md text-xl"
            style={{ animationDelay: "300ms" }}
          >
            {shop.tagline} Cuts from {formatPrice(fromPrice)}. Book online in a
            minute.
          </p>
          <div
            className="hero-fade flex flex-wrap gap-3"
            style={{ animationDelay: "400ms" }}
          >
            <LinkButton href="/book">Book now</LinkButton>
            <LinkButton href="/services" variant="outline">
              See the menu
            </LinkButton>
          </div>
          <ul
            className="hero-fade grid gap-2"
            style={{ animationDelay: "500ms" }}
          >
            {PROMISES.map((line) => (
              <li key={line} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-1 h-4 w-0.5 shrink-0 -skew-x-[25deg] bg-foreground"
                />
                {line}
              </li>
            ))}
          </ul>
          {shop.features.walkInQueue ? (
            <Link
              href="/queue"
              className="hero-fade inline-flex min-h-11 items-center font-medium underline underline-offset-4"
              style={{ animationDelay: "500ms" }}
            >
              No booking? Join the walk-in queue
            </Link>
          ) : null}
        </div>
        <PhotoPlaceholder
          alt={`Inside ${shop.name} (placeholder photo)`}
          ratio="4 / 3"
          className="grayscale [clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)] lg:aspect-square!"
        />
      </section>

      <div aria-hidden className="slash-divider mx-auto max-w-6xl" />

      <Section id="services" labelledBy="services-title">
        <SectionHeading
          id="services-title"
          action={
            <LinkButton href="/services" variant="outline">
              See full menu
            </LinkButton>
          }
        >
          Popular services
        </SectionHeading>
        <div className="border-t" data-animate="list">
          {preview.map((service) => (
            <ServiceRow key={service.id} service={service} />
          ))}
        </div>
      </Section>

      <Section id="barbers" labelledBy="barbers-title" className="pt-0">
        <SectionHeading
          id="barbers-title"
          action={
            <LinkButton href="/barbers" variant="outline">
              All barbers
            </LinkButton>
          }
        >
          Your barbers
        </SectionHeading>
        <ul
          data-animate="list"
          className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-8"
        >
          {barbers.map((barber) => (
            <li key={barber.id}>
              <BarberCard barber={barber} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="gallery" labelledBy="gallery-title" className="pt-0">
        <SectionHeading
          id="gallery-title"
          action={
            <LinkButton href="/gallery" variant="outline">
              See all photos
            </LinkButton>
          }
        >
          Fresh off the chair
        </SectionHeading>
        <GalleryStrip />
      </Section>

      <Section id="reviews" labelledBy="reviews-title" tone="inverted">
        <SectionHeading
          id="reviews-title"
          action={
            <RatingSummary
              rating={averageRating}
              count={reviewCount}
              className="text-xl"
            />
          }
        >
          What clients say
        </SectionHeading>
        <ul data-animate="list" className="grid gap-4 md:grid-cols-3">
          {reviews.slice(0, 3).map((review) => (
            <li key={review.id} className="flex">
              <ReviewCard review={review} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="visit" labelledBy="visit-title">
        <SectionHeading id="visit-title">Visit us</SectionHeading>
        <VisitPanel />
      </Section>
    </MotionRoot>
  );
}
