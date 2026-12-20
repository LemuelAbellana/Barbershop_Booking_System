"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/site/EmptyState";
import { LinkButton } from "@/components/site/LinkButton";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 md:py-20">
      <EmptyState
        title="This page didn't load"
        actions={
          <>
            <Button className="h-11 px-5 text-base" onClick={retry}>
              Try again
            </Button>
            <LinkButton href="/admin" variant="outline">
              Back to Today
            </LinkButton>
          </>
        }
      >
        The change may not have been saved. Try again, or go back to Today.
      </EmptyState>
    </div>
  );
}
