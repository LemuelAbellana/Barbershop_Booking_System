"use client";

import { data } from "@/lib/data";
import { ErrorState } from "./ErrorState";
import { HoursEditor } from "./HoursEditor";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { useLoad } from "@/components/data/useLoad";

export function HoursView() {
  const { data: settings, error, reload, retry } = useLoad(data.getSettings);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Hours"
        description="Weekly opening hours. Customers can only book inside them."
      />
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : settings ? (
        <HoursEditor settings={settings} onSaved={reload} />
      ) : (
        <ListSkeleton rows={7} />
      )}
      <p className="text-sm text-muted-foreground">
        Repeating patterns (like every other week) and one-off time off are not
        part of this version. To close on a weekday every week, switch it to
        closed.
      </p>
    </div>
  );
}
