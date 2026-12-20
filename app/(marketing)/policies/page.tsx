import type { Metadata } from "next";

import { MotionRoot } from "@/components/motion/MotionRoot";
import { LinkButton } from "@/components/site/LinkButton";
import { PageHeader } from "@/components/site/PageHeader";
import { shop } from "@/config/shop";

export const metadata: Metadata = { title: "Policies" };

const { policies } = shop;

const sections = [
  {
    title: "Cancel or reschedule",
    text: `You can cancel or reschedule for free up to ${policies.cancellationHours} hours before your booking. After that, call the shop.`,
  },
  {
    title: "Deposit",
    text: policies.depositPolicy,
  },
  {
    title: "Running late",
    text: `We hold your slot for ${policies.lateArrivalMinutes} minutes. If you will be later than that, call the shop.`,
  },
  {
    title: "Payment",
    text: `You pay at the shop. We take ${policies.payment}.`,
  },
];

export default function PoliciesPage() {
  return (
    <MotionRoot>
      <PageHeader title="Policies">
        The short version of how bookings work at {shop.name}.
      </PageHeader>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          {sections.map(({ title, text }, i) => (
            <section
              key={title}
              aria-labelledby={`policy-${i}`}
              className="border-t pt-6"
            >
              <h2 id={`policy-${i}`} className="mb-3 text-3xl">
                {title}
              </h2>
              <p className="max-w-prose text-lg">{text}</p>
            </section>
          ))}
        </div>
        <LinkButton href="/book" className="self-start">
          Book now
        </LinkButton>
      </div>
    </MotionRoot>
  );
}
