import { Skeleton } from "@/components/ui/skeleton";

export default function BookLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="mx-auto grid w-full max-w-5xl gap-3 px-4 pt-4"
    >
      <Skeleton className="h-10 w-2/3 max-w-sm" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-16 rounded-xl" />
      ))}
    </div>
  );
}
