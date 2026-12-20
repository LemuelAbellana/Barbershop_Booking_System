import { cn } from "@/lib/utils";

interface PhotoPlaceholderProps {
  alt: string;
  /** CSS aspect-ratio, e.g. "4 / 5". */
  ratio?: string;
  label?: string;
  className?: string;
}

// Replace with real photos (next/image) once Daily Grind supplies them.
export function PhotoPlaceholder({
  alt,
  ratio = "4 / 3",
  label,
  className,
}: PhotoPlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={alt}
      style={{ aspectRatio: ratio }}
      className={cn(
        "relative flex w-full items-end overflow-hidden bg-gradient-to-br from-accent via-muted to-card dark:from-input/40 dark:via-accent dark:to-muted",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-y-0 left-1/3 w-1 -skew-x-[25deg] bg-foreground/15 dark:bg-foreground/25"
      />
      {label ? (
        <span className="relative p-3 text-sm font-medium text-muted-foreground">
          {label}
        </span>
      ) : null}
    </div>
  );
}
