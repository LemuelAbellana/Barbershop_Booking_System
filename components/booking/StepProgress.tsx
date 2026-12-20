import { CheckIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { STEPS, type StepNumber } from "./params";

interface StepProgressProps {
  current: StepNumber;
  /** Where a finished step leads. Finished steps keep their choices. */
  hrefFor: (step: StepNumber) => string;
}

export function StepProgress({ current, hrefFor }: StepProgressProps) {
  return (
    <nav aria-label="Booking steps">
      <ol className="flex items-stretch gap-1">
        {STEPS.map(({ n, short }) => {
          const isCurrent = n === current;
          const isDone = n < current;
          const content = (
            <>
              <span className="flex items-center gap-1.5 font-display text-sm italic">
                {isDone ? (
                  <CheckIcon aria-hidden className="size-4" />
                ) : (
                  <span aria-hidden>{String(n).padStart(2, "0")}</span>
                )}
              </span>
              <span className="text-xs font-medium">{short}</span>
              {isDone ? <span className="sr-only">, done. Change</span> : null}
            </>
          );
          const shared = cn(
            "relative flex min-h-11 flex-1 flex-col items-center justify-center px-2 py-1.5 text-center",
            isCurrent &&
              "bg-primary text-primary-foreground [clip-path:polygon(7%_0,100%_0,93%_100%,0_100%)]",
            isDone && "border-y border-input text-foreground hover:bg-accent",
            !isCurrent &&
              !isDone &&
              "border-y border-border text-muted-foreground",
          );
          return (
            <li key={n} className="flex flex-1">
              {isDone ? (
                <Link href={hrefFor(n)} className={shared}>
                  {content}
                </Link>
              ) : (
                <span
                  className={shared}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
