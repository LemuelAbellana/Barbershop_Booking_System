import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/site/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { shop } from "@/config/shop";

/** A focused top bar instead of the marketing header: logo, a way out, theme. */
export function BookingShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
          <Link href="/" aria-label={`${shop.name}, home`} className="rounded">
            <Logo className="w-28" />
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center px-3 text-sm font-medium underline-offset-4 hover:underline"
            >
              Back to site
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
