import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import type { Ref } from "react";

import { STEPS, type StepNumber, stepTitle } from "./params";

/** Back and the step's name on one line, so the choices start near the top of a phone. */
export function StepHeading({
  step,
  backHref,
  ref,
}: {
  step: StepNumber;
  backHref?: string;
  ref?: Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="mb-4 flex min-h-11 items-center gap-3">
      {backHref ? (
        <Link
          href={backHref}
          aria-label="Back"
          className="grid size-11 shrink-0 place-items-center rounded-lg border border-input hover:bg-muted"
        >
          <ArrowLeftIcon aria-hidden className="size-5" />
        </Link>
      ) : null}
      {/* The bar above already shows the step number; the label stays for screen readers and the tab. */}
      <h1 ref={ref} tabIndex={-1} className="text-xl outline-none sm:text-3xl">
        <span className="sr-only">{`Step ${step} of ${STEPS.length} · `}</span>
        {stepTitle(step)}
      </h1>
    </div>
  );
}
