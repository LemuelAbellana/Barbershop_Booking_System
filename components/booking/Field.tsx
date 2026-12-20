import { CircleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

interface ControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}

interface FieldProps {
  id: string;
  label: string;
  isOptional?: boolean;
  error?: string;
  hint?: string;
  children: (control: ControlProps) => ReactNode;
}

/** Visible label, optional hint, and the error as text under the control, linked with aria-describedby. */
export function Field({
  id,
  label,
  isOptional,
  error,
  hint,
  children,
}: FieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-base font-medium">
        {label}
        {isOptional ? (
          <span className="font-normal text-muted-foreground"> (optional)</span>
        ) : null}
      </Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
      })}
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-sm font-medium"
        >
          <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
