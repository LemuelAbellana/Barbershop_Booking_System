"use client";

import { ExternalLinkIcon, LogOutIcon, MenuIcon } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { signOut } from "@/app/login/actions";
import { Logo } from "@/components/site/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { shop } from "@/config/shop";
import { AdminNav } from "./AdminNav";

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <Link
        href="/admin"
        aria-label={`${shop.name} admin, Today`}
        className="w-fit"
        onClick={onNavigate}
      >
        <Logo className="w-28" />
      </Link>
      <AdminNav onNavigate={onNavigate} />
      <div className="grid gap-2 border-t pt-4 text-sm">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium hover:bg-sidebar-accent"
        >
          <ExternalLinkIcon aria-hidden className="size-4" />
          View site
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 font-medium hover:bg-sidebar-accent"
          >
            <LogOutIcon aria-hidden className="size-4" />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh border-r bg-sidebar text-sidebar-foreground lg:block">
        <SidebarBody />
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b bg-background px-2 py-2 lg:justify-end lg:px-6">
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  className="size-11 lg:hidden"
                  aria-label="Open menu"
                />
              }
            >
              <MenuIcon aria-hidden className="size-5" />
            </SheetTrigger>
            <SheetContent
              side="left"
              className="bg-sidebar text-sidebar-foreground [&_[data-slot=sheet-close]]:size-11"
            >
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              <SheetDescription className="sr-only">
                Go to another admin page.
              </SheetDescription>
              <SidebarBody onNavigate={() => setIsMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <Link
            href="/admin"
            className="lg:hidden"
            aria-label={`${shop.name} admin`}
          >
            <Logo className="w-24" />
          </Link>
          <ThemeToggle />
        </div>
        <main id="admin-main" className="mx-auto w-full max-w-6xl p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
