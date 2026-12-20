import { Skeleton } from "@/components/ui/skeleton";

export default function MarketingLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="mx-auto w-full max-w-6xl px-4 pt-12 pb-16 sm:px-6 md:pt-20 lg:px-8"
    >
      <Skeleton className="h-16 w-3/4 max-w-xl md:h-24" />
      <Skeleton className="mt-6 h-6 w-full max-w-prose" />
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
