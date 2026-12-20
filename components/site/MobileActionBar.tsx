import { PhoneIcon } from "lucide-react";

import { shop } from "@/config/shop";

import { LinkButton } from "./LinkButton";

/** Fixed at the bottom on phones. The layout adds matching bottom padding so it never covers content. */
export function MobileActionBar() {
  return (
    <div
      data-animate="action-bar"
      className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <LinkButton href="/book" className="flex-1">
        Book now
      </LinkButton>
      <LinkButton
        href={shop.contact.phoneHref}
        variant="outline"
        className="flex-1"
      >
        <PhoneIcon aria-hidden className="size-4" />
        Call
      </LinkButton>
    </div>
  );
}
