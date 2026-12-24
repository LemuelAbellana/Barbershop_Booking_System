import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { shop } from "@/config/shop";
import {
  formatDate,
  formatDateLong,
  formatDuration,
  formatPrice,
  formatTime,
} from "@/lib/format";
import type { Service } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface Choice {
  service?: Service;
  barberLabel?: string;
  date?: string;
  time?: string;
}

/** Two short lines for phones: the service and its price, then what has been chosen. */
export function SummaryLine({ service, barberLabel, date, time }: Choice) {
  if (!service) return <>Pick a service to see the price.</>;
  const when = [date && formatDate(date), time && formatTime(time)]
    .filter(Boolean)
    .join(" · ");
  return (
    <span className="flex items-baseline justify-between gap-3">
      <span className="min-w-0">
        <span className="block font-semibold">{service.name}</span>
        <span className="block text-muted-foreground">
          {[formatDuration(service.durationMin), barberLabel]
            .filter(Boolean)
            .join(" · ")}
          {/* Date and time wrap together, never in the middle. */}
          {when ? <span className="inline-block">&nbsp;· {when}</span> : null}
        </span>
      </span>
      <span className="shrink-0 text-xl font-semibold">
        {formatPrice(service.price)}
      </span>
    </span>
  );
}

export function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4 py-2 not-last:border-b">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

/** Step 4 on phones: the whole choice in four lines, so the form starts near the top. */
export function MobileSummary(choice: Choice) {
  return (
    <section
      aria-label="Your booking"
      className="mb-6 rounded-xl border border-input bg-card p-4 text-sm tabular-nums lg:hidden"
    >
      <SummaryLine {...choice} />
      <p className="mt-2 border-t pt-2 text-muted-foreground">
        {shop.policies.depositPolicy} Times are Manila time.
      </p>
    </section>
  );
}

/** Every cost and choice so far, beside the steps on desktop. */
export function SummaryCard({ service, barberLabel, date, time }: Choice) {
  const notYet = <span className="text-muted-foreground">Not chosen yet</span>;
  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-xl border border-input bg-card p-4"
    >
      <h2 id="summary-heading" className="mb-2 text-lg">
        Your booking
      </h2>
      <dl className="text-sm">
        <Row label="Service">{service?.name ?? notYet}</Row>
        <Row label="Barber">{barberLabel ?? notYet}</Row>
        <Row label="Date">{date ? formatDateLong(date) : notYet}</Row>
        <Row label="Time">
          {time ? `${formatTime(time)} (Manila time)` : notYet}
        </Row>
        <Row label="Duration">
          {service ? formatDuration(service.durationMin) : notYet}
        </Row>
        <Row label="Price">
          {service ? (
            <span className="text-base font-semibold">
              {formatPrice(service.price)}
            </span>
          ) : (
            notYet
          )}
        </Row>
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        {shop.policies.depositPolicy}
      </p>
    </section>
  );
}

interface NextActionProps {
  label: string;
  isDisabled: boolean;
  onNext: () => void;
  /** Draws an arrow: the button leads to the next step. */
  isForward?: boolean;
}

/** Sticky on mobile; it sits above the page bottom edge and clears the home indicator. */
export function SummaryBar({
  line,
  action,
}: {
  line: ReactNode;
  action: NextActionProps;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-input bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <p className="mx-auto mb-2 max-w-2xl text-sm tabular-nums">{line}</p>
      <NextButton {...action} className="mx-auto max-w-2xl" />
    </div>
  );
}

export function NextButton({
  label,
  isDisabled,
  onNext,
  isForward,
  className,
}: NextActionProps & { className?: string }) {
  return (
    <Button
      className={cn("h-12 w-full text-base", className)}
      disabled={isDisabled}
      onClick={onNext}
    >
      {label}
      {isForward && !isDisabled ? <ArrowRightIcon aria-hidden /> : null}
    </Button>
  );
}
