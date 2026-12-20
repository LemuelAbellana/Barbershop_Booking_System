import type { Metadata } from "next";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { LinkButton } from "@/components/site/LinkButton";
import { PageHeader } from "@/components/site/PageHeader";
import { ServiceRow } from "@/components/site/ServiceRow";
import { getSiteData } from "@/components/site/siteData";
import { shop } from "@/config/shop";
import { SERVICE_CATEGORIES } from "@/lib/types";

export const metadata: Metadata = { title: "Services and prices" };

export default async function ServicesPage() {
  const { services } = await getSiteData();

  return (
    <MotionRoot>
      <PageHeader title="Services">
        Pick a service to start your booking. You pay at the shop:{" "}
        {shop.policies.payment}.
      </PageHeader>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
        {SERVICE_CATEGORIES.map((category) => {
          const inCategory = services.filter((s) => s.category === category);
          if (inCategory.length === 0) return null;
          return (
            <section
              key={category}
              aria-labelledby={`category-${category}`}
              data-animate="list"
            >
              <h2 id={`category-${category}`} className="mb-4 text-3xl">
                {category}
              </h2>
              <div className="border-t">
                {inCategory.map((service) => (
                  <ServiceRow key={service.id} service={service} />
                ))}
              </div>
            </section>
          );
        })}
        <LinkButton href="/book" className="self-start">
          Book now
        </LinkButton>
      </div>
    </MotionRoot>
  );
}
