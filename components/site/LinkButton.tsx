import Link from "next/link";
import type { ComponentProps } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LinkButtonProps = ComponentProps<typeof Link> & {
  variant?: "default" | "outline" | "ghost";
};

/** A link that looks like a button, with the 44px touch height the shadcn default lacks. */
export function LinkButton({
  variant = "default",
  className,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={cn(
        buttonVariants({ variant }),
        "h-11 px-5 text-base font-semibold",
        variant === "outline" && "border-input",
        className,
      )}
      {...props}
    />
  );
}
