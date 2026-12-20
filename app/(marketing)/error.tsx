"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/site/EmptyState";
import { LinkButton } from "@/components/site/LinkButton";
import { shop } from "@/config/shop";

export default function MarketingError({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 md:py-20">
      <EmptyState
        title="This page didn't load"
        actions={
          <>
            <Button className="h-11 px-5 text-base" onClick={retry}>
              Try again
            </Button>
            <LinkButton href="/" variant="outline">
              Back to home
            </LinkButton>
          </>
        }
      >
        Check your connection and try again. If it keeps failing, call us on{" "}
        {shop.contact.phone}.
      </EmptyState>
    </div>
  );
}
