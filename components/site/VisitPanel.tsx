import { MapPinIcon, PhoneIcon } from "lucide-react";

import { shop } from "@/config/shop";

import { LinkButton } from "./LinkButton";
import { OpenNowBadge } from "./OpenNowBadge";
import { PhotoPlaceholder } from "./PhotoPlaceholder";
import { getSiteData } from "./siteData";

/** Map placeholder, address, phone and today's open status. The full hours table lives in the footer. Shared by the home page and /visit. */
export async function VisitPanel() {
  const { opening } = await getSiteData();
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <div className="flex flex-col gap-4">
        <PhotoPlaceholder
          alt={`Map placeholder for ${shop.contact.address}`}
          ratio="4 / 3"
          label="Map goes here"
          className="grayscale"
        />
        <LinkButton
          href={shop.contact.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start"
        >
          <MapPinIcon aria-hidden className="size-4" />
          Get directions
          <span className="sr-only"> (opens in a new tab)</span>
        </LinkButton>
      </div>
      <div className="flex flex-col gap-8">
        <address className="flex flex-col gap-3 not-italic">
          <p className="text-xl">{shop.contact.address}</p>
          <a
            href={shop.contact.phoneHref}
            className="inline-flex min-h-11 items-center gap-2 self-start text-xl font-semibold tabular-nums underline-offset-4 hover:underline"
          >
            <PhoneIcon aria-hidden className="size-5" />
            {shop.contact.phone}
          </a>
        </address>
        <div className="flex flex-col items-start gap-1">
          <OpenNowBadge {...opening} />
          <a
            href="#footer-hours"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            See all opening hours
          </a>
        </div>
      </div>
    </div>
  );
}
