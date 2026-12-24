import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** A date input with its label and error. */
export function DayField({
  id,
  label,
  min,
  error,
  ...input
}: ComponentProps<typeof Input> & {
  id: string;
  label: string;
  error: string | undefined;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="date"
        min={min || undefined}
        className="h-11 border-input text-base"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...input}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
