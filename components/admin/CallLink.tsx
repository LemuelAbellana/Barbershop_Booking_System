import { PhoneIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { formatPhone } from "@/lib/format";
import { cn } from "@/lib/utils";

interface CallLinkProps {
  /** Empty for a walk-in who left no number: nothing renders. */
  phone: string | undefined;
  /** "link" is the underlined number. The others look like buttons. */
  variant?: "link" | "default" | "outline";
  className?: string;
  /** Just "Call", where the number is already on screen or space is tight. */
  short?: boolean;
}

export function CallLink({
  phone,
  variant = "link",
  className,
  short,
}: CallLinkProps) {
  if (!phone) return null;
  return (
    <a
      href={`tel:${phone}`}
      className={cn(
        variant === "link"
          ? "inline-flex min-h-11 w-fit items-center gap-2 underline underline-offset-4"
          : cn(buttonVariants({ variant }), "h-11 gap-2 px-4"),
        variant === "outline" && "border-input",
        className,
      )}
    >
      <PhoneIcon aria-hidden className="size-4" />
      <span className={variant === "link" ? "sr-only" : undefined}>Call </span>
      <span className={short ? "sr-only" : undefined}>
        {formatPhone(phone)}
      </span>
    </a>
  );
}
