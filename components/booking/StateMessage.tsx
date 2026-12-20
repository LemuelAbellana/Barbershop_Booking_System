import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

/** Shared empty, not-found and error block: what happened, then the next action. */
export function StateMessage({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-3 rounded-xl border border-input bg-card p-5"
    >
      <h2 className="text-xl">{title}</h2>
      {children ? (
        <p className="text-sm text-muted-foreground">{children}</p>
      ) : null}
      {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="grid gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}
