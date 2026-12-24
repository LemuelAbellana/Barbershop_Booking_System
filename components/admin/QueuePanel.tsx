"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import { formatDuration } from "@/lib/format";
import type { Barber, QueueEntry, QueueState, Service } from "@/lib/types";
import { CallLink } from "./CallLink";
import { EmptyNote } from "./EmptyNote";
import { messageOf } from "./toastError";

interface QueuePanelProps {
  queue: QueueState;
  barbers: Barber[];
  services: Service[];
  /** Serving puts a booking on the day, so the whole page loads again. */
  onChanged: () => void;
}

export function QueuePanel({
  queue,
  barbers,
  services,
  onChanged,
}: QueuePanelProps) {
  const [busyId, setBusyId] = useState<string>();
  const [problem, setProblem] = useState<{ id: string; text: string }>();
  const heading = useRef<HTMLHeadingElement>(null);

  async function act(id: string, action: () => Promise<string>) {
    setBusyId(id);
    setProblem(undefined);
    try {
      toast.success(await action());
      heading.current?.focus();
      onChanged();
    } catch (error) {
      setProblem({ id, text: messageOf(error) });
    } finally {
      setBusyId(undefined);
    }
  }

  const serve = (entry: QueueEntry) =>
    act(entry.id, async () => {
      const booking = await data.serveWalkIn(entry.id);
      const barber = barbers.find((b) => b.id === booking.barberId);
      return `${entry.name} is with ${barber?.name ?? "a barber"}.`;
    });

  const remove = (entry: QueueEntry) =>
    act(entry.id, async () => {
      await data.removeFromQueue(entry.id);
      return `${entry.name} is off the queue.`;
    });

  return (
    <section aria-labelledby="queue-heading" data-slot="admin-queue-panel">
      <h2
        ref={heading}
        tabIndex={-1}
        id="queue-heading"
        className="mb-1 text-xl"
      >
        Walk-in queue
      </h2>
      <p className="mb-3 text-sm text-muted-foreground">
        {queue.newcomerWaitMin === 0
          ? "Someone joining now would be next."
          : `Someone joining now would wait about ${formatDuration(queue.newcomerWaitMin)}.`}
      </p>
      {queue.entries.length === 0 ? (
        <EmptyNote title="Nobody is waiting.">
          Walk-ins join from the{" "}
          <Link
            href="/queue"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            public queue page
          </Link>
          .
        </EmptyNote>
      ) : (
        <ol className="divide-y border-y">
          {queue.entries.map((entry, index) => (
            <li
              key={entry.id}
              className="grid gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <div className="min-w-0">
                <p className="font-medium">
                  <span className="tabular-nums">{index + 1}.</span>{" "}
                  {entry.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {services.find((s) => s.id === entry.serviceId)?.name ??
                    "Service"}
                  {" · "}
                  {entry.estimatedWaitMin === 0
                    ? "next up"
                    : `about ${formatDuration(entry.estimatedWaitMin)} wait`}
                </p>
                <CallLink phone={entry.phone} className="text-sm" />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={index === 0 ? "default" : "outline"}
                  className="h-11 min-w-20 border-input px-4"
                  disabled={busyId !== undefined}
                  onClick={() => serve(entry)}
                >
                  Serve
                  <span className="sr-only">, {entry.name}</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-11 border-input px-4"
                  disabled={busyId !== undefined}
                  onClick={() => remove(entry)}
                >
                  Remove
                  <span className="sr-only">, {entry.name}</span>
                </Button>
              </div>
              {problem?.id === entry.id ? (
                <p
                  role="alert"
                  className="rounded-lg border-2 border-foreground p-3 text-sm font-medium sm:col-span-2"
                >
                  {problem.text}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
