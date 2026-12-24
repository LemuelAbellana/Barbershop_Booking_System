import Link from "next/link";

import { shop } from "@/config/shop";

import { HoursTable } from "./HoursTable";
import { Logo } from "./Logo";
import { navItems } from "./nav";
import { getSiteData } from "./siteData";

const footerLink =
  "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

export async function SiteFooter() {
  const { opening } = await getSiteData();
  return (
    <footer className="mt-auto border-t bg-card text-card-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[0.7fr_1.4fr_1.3fr_0.7fr] lg:px-8">
        <div className="flex flex-col gap-4">
          <Logo className="w-32" />
          <p className="text-muted-foreground">{shop.tagline}</p>
        </div>

        <section aria-labelledby="footer-hours">
          <h2 id="footer-hours" className="mb-3 text-xl">
            Hours
          </h2>
          <HoursTable hours={opening.hours} />
        </section>

        <section aria-labelledby="footer-contact">
          <h2 id="footer-contact" className="mb-3 text-xl">
            Find us
          </h2>
          <address className="flex flex-col items-start not-italic">
            <p className="mb-2">{shop.contact.address}</p>
            <a href={shop.contact.phoneHref} className={footerLink}>
              {shop.contact.phone}
            </a>
            {Object.entries(shop.socials).map(([name, { label, url }]) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={footerLink}
              >
                <span className="capitalize">{name}</span>
                <span className="ml-2 text-muted-foreground">{label}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </address>
        </section>

        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className="mb-3 text-xl">
            Pages
          </h2>
          <ul className="flex flex-col items-start">
            {[
              ...navItems,
              ...(shop.features.walkInQueue
                ? [{ href: "/queue", label: "Walk-in queue" }]
                : []),
              { href: "/policies", label: "Policies" },
            ].map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={footerLink}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="border-t py-6 text-center text-sm text-muted-foreground">
        &copy; {shop.name}. All rights reserved.
      </p>
    </footer>
  );
}
