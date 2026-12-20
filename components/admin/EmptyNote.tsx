import type { ReactNode } from "react";

/** What is missing, and the next step. */
export function EmptyNote({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-input p-6 text-center">
      <p className="font-medium">{title}</p>
      {children ? (
        <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}
