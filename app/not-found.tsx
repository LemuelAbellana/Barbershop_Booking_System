import type { Metadata } from "next";
import Image from "next/image";

import { EmptyState } from "@/components/site/EmptyState";
import { LinkButton } from "@/components/site/LinkButton";
import { shop } from "@/config/shop";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center gap-8 px-4 py-12"
    >
      <Image
        src="/brand/daily-grind-sticker.svg"
        alt={shop.name}
        width={320}
        height={167}
        className="h-auto w-56 md:w-72"
        loading="eager"
      />
      <EmptyState
        as="h1"
        title="Page not found"
        className="w-full"
        actions={
          <>
            <LinkButton href="/">Back to home</LinkButton>
            <LinkButton href="/book" variant="outline">
              Book a haircut
            </LinkButton>
          </>
        }
      >
        That page doesn&apos;t exist or has moved. Go back home or book your
        next cut.
      </EmptyState>
    </main>
  );
}
