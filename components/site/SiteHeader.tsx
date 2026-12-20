import Link from "next/link";

import { shop } from "@/config/shop";

import { LinkButton } from "./LinkButton";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";
import { NavLinks } from "./NavLinks";
import { OpenNowBadge } from "./OpenNowBadge";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={`${shop.name}, home`}
          className="flex min-h-11 shrink-0 items-center"
        >
          <Logo className="w-24" />
        </Link>
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <NavLinks className="flex items-center gap-6" />
        </nav>
        <OpenNowBadge className="hidden lg:inline-flex" />
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <ThemeToggle />
          <MobileNav />
          <LinkButton href="/book" className="hidden md:inline-flex">
            Book now
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
