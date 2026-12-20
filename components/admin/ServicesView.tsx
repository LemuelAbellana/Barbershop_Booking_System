"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { data } from "@/lib/data";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { ServiceDialog } from "./ServiceDialog";
import { useLoad } from "@/components/data/useLoad";

const loadServices = async () => {
  const [services, settings] = await Promise.all([
    data.getServices(),
    data.getSettings(),
  ]);
  return { services, depositEnabled: settings.depositEnabled };
};

export function ServicesView() {
  const { data: loaded, error, reload, retry } = useLoad(loadServices);
  const [target, setTarget] = useState<Service | "new" | null>(null);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Services"
        description="What customers can book, and what it costs."
        actions={
          <Button className="h-11 px-5" onClick={() => setTarget("new")}>
            <PlusIcon aria-hidden data-icon="inline-start" />
            Add service
          </Button>
        }
      />
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !loaded ? (
        <ListSkeleton rows={6} />
      ) : loaded.services.length === 0 ? (
        <EmptyNote title="No services yet.">
          Add the first one with the button above.
        </EmptyNote>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead className="hidden sm:table-cell">Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="hidden sm:table-cell">Time</TableHead>
                <TableHead className="hidden md:table-cell">Deposit</TableHead>
                <TableHead className="w-14">
                  <span className="sr-only">Edit</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loaded.services.map((service) => (
                <TableRow key={service.id}>
                  <TableCell className="whitespace-normal">
                    <span className="font-medium">{service.name}</span>
                    <span className="block text-xs text-muted-foreground sm:hidden">
                      {service.category}, {formatDuration(service.durationMin)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {service.category}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatPrice(service.price)}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {formatDuration(service.durationMin)}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        disabled
                        checked={service.depositRequired}
                        readOnly
                        className="size-5 accent-primary disabled:opacity-50"
                      />
                      {service.depositRequired ? "Required" : "Not required"}
                    </label>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={`Edit ${service.name}`}
                      onClick={() => setTarget(service)}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {loaded.depositEnabled ? null : (
            <p className="text-sm text-muted-foreground">
              Deposits are off, so the deposit setting can&apos;t be changed.
              Turn them on in Settings first.
            </p>
          )}
        </>
      )}
      <ServiceDialog
        target={target}
        canRequireDeposit={loaded?.depositEnabled ?? false}
        onClose={() => setTarget(null)}
        onSaved={reload}
      />
    </div>
  );
}
