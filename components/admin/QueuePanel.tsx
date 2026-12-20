"use client";

import { useState } from "react";

import { EmptyState } from "@/components/site/EmptyState";
import { LinkButton } from "@/components/site/LinkButton";
import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import { formatDuration } from "@/lib/format";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { useLoad } from "@/components/data/useLoad";

async function loadQueue() {
  const [queue, services] = await Promise.all([
    data.getQueue(),
    data.getServices(),
  ]);
  return { queue, services };
}

/** Today's walk-in queue. Serving and removing both take the person off the list. */
export function QueuePanel() {
  const { data: state, error, reload, retry } = useLoad(loadQueue);
  const [busyId, setBusyId] = useState<string>();
  const [problem, setProblem] = useState<string>();

  async function takeOff(id: string) {
    setBusyId(id);
    setProblem(undefined);
    try {
      await data.removeFromQueue(id);
      reload();
    } catch {
      setProblem("We couldn't update the queue. Try again.");
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <section aria-labelledby="queue-heading" data-slot="admin-queue-panel">
      <h2 id="queue-heading" className="mb-3 text-lg">
        Walk-in queue
      </h2>
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !state ? (
        <ListSkeleton rows={3} />
      ) : state.queue.length === 0 ? (
        <EmptyState
          title="Nobody is waiting."
          actions={
            <LinkButton href="/queue" variant="outline">
              Open the public queue page
            </LinkButton>
          }
        >
          Walk-ins join from the queue page and show up here.
        </EmptyState>
      ) : (
        <>
          {problem ? (
            <p role="alert" className="mb-3 text-sm font-medium">
              {problem}
            </p>
          ) : null}
          <ol className="grid gap-3">
            {state.queue.map((entry, index) => {
              const service = state.services.find(
                (s) => s.id === entry.serviceId,
              );
              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-input p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      <span className="tabular-nums">{index + 1}.</span>{" "}
                      {entry.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {service?.name ?? "Service"} ·{" "}
                      {entry.estimatedWaitMin === 0
                        ? "next up"
                        : `about ${formatDuration(entry.estimatedWaitMin)} wait`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      className="h-11 px-4"
                      disabled={busyId === entry.id}
                      onClick={() => takeOff(entry.id)}
                    >
                      Serve
                      <span className="sr-only"> {entry.name}</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 border-input px-4"
                      disabled={busyId === entry.id}
                      onClick={() => takeOff(entry.id)}
                    >
                      Remove
                      <span className="sr-only"> {entry.name}</span>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
