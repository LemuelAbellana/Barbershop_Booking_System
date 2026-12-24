"use client";

import { MenuIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { NavLinks } from "./NavLinks";
import { OpenNowBadge, type Opening } from "./OpenNowBadge";

export function MobileNav({ opening }: { opening: Opening }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 md:hidden"
            aria-label="Open menu"
          />
        }
      >
        <MenuIcon aria-hidden className="size-5" />
      </SheetTrigger>
      <SheetContent showCloseButton={false} className="p-6">
        <SheetClose
          render={
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-3 right-3 size-11"
              aria-label="Close menu"
            />
          }
        >
          <XIcon aria-hidden className="size-5" />
        </SheetClose>
        <SheetTitle className="text-3xl">Menu</SheetTitle>
        <SheetDescription className="sr-only">
          Pages on this site.
        </SheetDescription>
        <nav aria-label="Main">
          <NavLinks
            className="flex flex-col"
            linkClassName="w-full border-b py-3 text-xl"
            onNavigate={() => setIsOpen(false)}
          />
        </nav>
        <OpenNowBadge {...opening} className="self-start text-xs" />
      </SheetContent>
    </Sheet>
  );
}
