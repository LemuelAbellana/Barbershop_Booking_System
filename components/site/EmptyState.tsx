import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  /** Use "h1" when this is the whole page, like the 404. */
  as?: "h1" | "h2";
  children?: ReactNode;
  /** What the visitor can do next. Always required: a dead end is not allowed. */
  actions: ReactNode;
  className?: string;
}

/** What is missing, why, and the next step. For empty lists, errors and the 404. */
export function EmptyState({
  title,
  as: Heading = "h2",
  children,
  actions,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-xl border border-input bg-card p-6",
        className,
      )}
    >
      <Heading className="text-2xl md:text-3xl">{title}</Heading>
      {children ? (
        <p className="max-w-prose text-muted-foreground">{children}</p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-3">{actions}</div>
    </div>
  );
}
