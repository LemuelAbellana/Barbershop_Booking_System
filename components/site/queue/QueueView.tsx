"use client";

import { LoaderCircleIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useLoad } from "@/components/data/useLoad";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { data } from "@/lib/data";
import type { Service } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EmptyState } from "../EmptyState";
import { LinkButton } from "../LinkButton";
import { OpenNowBadge, useOpenText, type Opening } from "../OpenNowBadge";
import { JoinQueueForm } from "./JoinQueueForm";
import { forgetEntry, loadQueue } from "./queueData";
import { waitText } from "./queueWait";

const REFRESH_MS = 20_000;

const cardClass =
  "grid content-start gap-4 rounded-xl border border-input bg-card p-6";

export function QueueView({
  services,
  opening,
}: {
  services: Service[];
  opening: Opening;
}) {
  const {
    data: queue,
    error,
    reload,
    retry,
  } = useLoad(loadQueue, { refreshMs: REFRESH_MS });
  const [isLeaving, setIsLeaving] = useState(false);
  const isClosed = useOpenText(opening).startsWith("Closed");

  if (error) {
    return (
      <EmptyState
        title="We couldn't load the queue"
        actions={
          <>
            <Button className="h-11 px-5 text-base" onClick={retry}>
              Try again
            </Button>
            <LinkButton href="/book" variant="outline">
              Book a time instead
            </LinkButton>
          </>
        }
      >
        {error}
      </EmptyState>
    );
  }
  if (!queue) {
    return (
      <div
        role="status"
        aria-label="Loading the queue"
        className="grid gap-6 lg:grid-cols-2"
      >
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const { entries, newcomerWaitMin, mineId } = queue;
  const myIndex = entries.findIndex((e) => e.id === mineId);
  const mine = entries[myIndex];
  const isNext = myIndex === 0;

  let headline = waitText(entries.length, newcomerWaitMin);
  let detail =
    entries.length === 0
      ? "Nobody is waiting. Join now and you're next."
      : "This is how long a new walk-in waits.";
  if (isNext && mine) {
    headline = "You're next";
    detail = `Please come to the shop now, ${mine.name}.`;
  } else if (mine) {
    headline = waitText(myIndex, mine.estimatedWaitMin);
    detail = `You're in the queue, ${mine.name}. This page updates by itself.`;
  } else if (isClosed && entries.length === 0) {
    // People in line means the shop is open, whatever this phone's clock says.
    headline = "Closed now";
    detail = "You can join the queue once the shop is open.";
  }

  async function leave() {
    if (!mine) return;
    setIsLeaving(true);
    try {
      await data.removeFromQueue(mine.id);
      forgetEntry();
      reload();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't remove you from the queue. Try again.",
      );
    } finally {
      setIsLeaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
      <section
        aria-labelledby="queue-status"
        className={cn(
          cardClass,
          isNext && "border-foreground bg-foreground text-background",
        )}
      >
        <h2 id="queue-status" className="text-xl">
          {mine ? "Your place" : "Right now"}
        </h2>
        <div aria-live="polite" aria-atomic className="grid gap-3">
          <p className="font-display text-4xl leading-[0.95] font-black uppercase italic tabular-nums md:text-5xl">
            {headline}
          </p>
          <p
            className={isNext ? "text-lg font-medium" : "text-muted-foreground"}
          >
            {detail}
          </p>
        </div>
        <OpenNowBadge {...opening} className="self-start justify-self-start" />
      </section>

      <section aria-labelledby="queue-join" className={cardClass}>
        {mine ? (
          <>
            <h2 id="queue-join" className="text-xl">
              Can&apos;t wait?
            </h2>
            <p className="text-muted-foreground">
              Leave the queue to free your place, or book a time that suits you.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                className="h-11 border-input px-5 text-base"
                disabled={isLeaving}
                onClick={leave}
              >
                {isLeaving ? (
                  <LoaderCircleIcon aria-hidden className="animate-spin" />
                ) : null}
                Leave the queue
              </Button>
              <LinkButton href="/book">Book a time</LinkButton>
            </div>
          </>
        ) : (
          <>
            <h2 id="queue-join" className="text-xl">
              Join the queue
            </h2>
            <JoinQueueForm services={services} onJoined={reload} />
            <p className="text-sm text-muted-foreground">
              Want a set time instead?{" "}
              <Link
                href="/book"
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                Book ahead
              </Link>
              .
            </p>
          </>
        )}
      </section>
    </div>
  );
}
