"use client";

import { data } from "@/lib/data";
import { ErrorState } from "./ErrorState";
import { HoursEditor } from "./HoursEditor";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { TimeOffSection } from "./TimeOffSection";
import { useLoad } from "@/components/data/useLoad";

export function HoursView() {
  const { data: settings, error, reload, retry } = useLoad(data.getSettings);

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-8">
      <PageHeader
        title="Hours & time off"
        description="When customers can book, and the days someone is out."
      />
      <TimeOffSection />
      <div aria-hidden className="slash-divider" />
      <section aria-labelledby="weekly-heading" className="grid gap-3">
        <h2 id="weekly-heading" className="text-xl">
          Weekly hours
        </h2>
        <p className="text-sm text-muted-foreground">
          To close on the same weekday every week, switch that day to closed.
        </p>
        {error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : settings ? (
          <HoursEditor settings={settings} onSaved={reload} />
        ) : (
          <ListSkeleton rows={7} />
        )}
      </section>
    </div>
  );
}
