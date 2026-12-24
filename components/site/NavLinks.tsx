"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

import { navItems } from "./nav";

interface NavLinksProps {
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
}

/**
 * The address is unknown while the server rebuilds a page like /barbers/[slug], for example after the owner changes
 * the shop. Without the fallback that page crashes instead of showing the links without an underline.
 */
export function NavLinks(props: NavLinksProps) {
  return (
    <Suspense fallback={<LinkList {...props} pathname="" />}>
      <CurrentLinkList {...props} />
    </Suspense>
  );
}

function CurrentLinkList(props: NavLinksProps) {
  return <LinkList {...props} pathname={usePathname()} />;
}

function LinkList({
  className,
  linkClassName,
  onNavigate,
  pathname,
}: NavLinksProps & { pathname: string }) {
  return (
    <ul className={className}>
      {navItems.map(({ href, label }) => {
        const isCurrent = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={isCurrent ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "inline-flex min-h-11 items-center font-display text-sm uppercase italic underline-offset-8 hover:underline",
                isCurrent && "underline decoration-2",
                linkClassName,
              )}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
