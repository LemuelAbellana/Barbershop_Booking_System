"use client";

import { data } from "@/lib/data";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { SettingsForm } from "./SettingsForm";
import { ThemePreview } from "./ThemePreview";
import { useLoad } from "@/components/data/useLoad";

export function SettingsView() {
  const { data: settings, error, retry } = useLoad(data.getSettings);

  return (
    <div className="grid gap-10">
      <PageHeader
        title="Settings"
        description="Policies and how the public site looks."
      />
      <section aria-labelledby="policies-heading" className="grid gap-4">
        <h2 id="policies-heading" className="text-xl">
          Policies
        </h2>
        {error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : settings ? (
          <SettingsForm settings={settings} />
        ) : (
          <ListSkeleton rows={2} />
        )}
      </section>
      <section aria-labelledby="preview-heading" className="grid gap-4">
        <h2 id="preview-heading" className="text-xl">
          Public site preview
        </h2>
        <p className="text-sm text-muted-foreground">
          See the customer site in light or dark. This also switches the theme
          here.
        </p>
        <ThemePreview />
      </section>
    </div>
  );
}
