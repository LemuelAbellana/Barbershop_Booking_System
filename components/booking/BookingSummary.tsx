import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { shop } from "@/config/shop";
import {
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

/** One line for the mobile bar, like "Regular Haircut · Any barber · ₱100 · 30 min". */
export function summaryLine({ service, barberLabel }: Choice): string {
  if (!service) return "Pick a service to see the price.";
  return [
    service.name,
    barberLabel,
    formatPrice(service.price),
    formatDuration(service.durationMin),
  ]
    .filter(Boolean)
    .join(" · ");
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

/** Every cost and choice so far. Used beside the steps on desktop and above the form on mobile. */
export function SummaryCard({
  service,
  barberLabel,
  date,
  time,
  className,
}: Choice & { className?: string }) {
  const notYet = <span className="text-muted-foreground">Not chosen yet</span>;
  return (
    <section
      aria-labelledby="summary-heading"
      className={cn("rounded-xl border border-input bg-card p-4", className)}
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
}

/** Sticky on mobile; it sits above the page bottom edge and clears the home indicator. */
export function SummaryBar({
  line,
  action,
}: {
  line: string;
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
  className,
}: NextActionProps & { className?: string }) {
  return (
    <Button
      className={cn("h-12 w-full text-base", className)}
      disabled={isDisabled}
      onClick={onNext}
    >
      {label}
    </Button>
  );
}
