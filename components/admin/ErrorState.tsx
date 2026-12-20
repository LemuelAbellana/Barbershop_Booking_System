import { TriangleAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-input p-4"
    >
      <p className="flex items-start gap-2 text-sm">
        <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        {message}
      </p>
      <Button
        variant="outline"
        className="h-11 border-input px-4"
        onClick={onRetry}
      >
        Try again
      </Button>
    </div>
  );
}
