"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/site/EmptyState";
import { LinkButton } from "@/components/site/LinkButton";

export default function BookError({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 md:py-20">
      <EmptyState
        title="This page didn't load"
        actions={
          <>
            <Button className="h-11 px-5 text-base" onClick={retry}>
              Try again
            </Button>
            <LinkButton href="/book" variant="outline">
              Start over
            </LinkButton>
          </>
        }
      >
        Try again, or start over from the first step.
      </EmptyState>
    </div>
  );
}
