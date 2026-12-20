import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";

import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";

/** The whole row is the link: it starts a booking with this service chosen. */
export function ServiceRow({
  service,
  barberId,
}: {
  service: Service;
  /** Keeps the barber chosen on a profile page when the row is followed. */
  barberId?: string;
}) {
  return (
    <Link
      href={`/book?service=${service.id}${barberId ? `&barber=${barberId}` : ""}`}
      className="group flex min-h-20 items-center gap-4 border-b px-2 py-4 hover:bg-muted sm:px-4"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight uppercase italic sm:text-xl">
          {service.name}
          {service.isPopular ? (
            <span className="mt-1 block w-fit rounded-full border border-input px-2 py-0.5 font-sans text-xs font-medium tracking-normal normal-case not-italic sm:mt-0 sm:ml-3 sm:inline-block sm:translate-y-[-2px] sm:align-middle">
              Popular
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-muted-foreground">
          {service.description}
        </span>
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block text-lg font-semibold">
          {formatPrice(service.price)}
        </span>
        <span className="block text-sm text-muted-foreground">
          {formatDuration(service.durationMin)}
        </span>
      </span>
      <ArrowUpRightIcon aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}
