import { CheckIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ChoiceCardProps extends Omit<ComponentProps<"input">, "type"> {
  children: ReactNode;
}

/** A real radio input, drawn as a card. Selected = inverted fill + check mark, never colour alone. */
export function ChoiceCard({ children, className, ...input }: ChoiceCardProps) {
  return (
    <label
      className={cn(
        "group relative flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card p-4 text-card-foreground transition-colors not-has-checked:hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        className,
      )}
    >
      <input type="radio" className="peer sr-only" {...input} />
      <div className="min-w-0 flex-1">{children}</div>
      <span
        aria-hidden
        className="grid size-6 shrink-0 place-items-center rounded-full border border-input group-has-checked:border-primary-foreground group-has-checked:bg-primary-foreground group-has-checked:text-primary"
      >
        <CheckIcon className="size-4 opacity-0 group-has-checked:opacity-100" />
      </span>
    </label>
  );
}
