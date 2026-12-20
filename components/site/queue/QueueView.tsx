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
import { EmptyState } from "../EmptyState";
import { LinkButton } from "../LinkButton";
import { OpenNowBadge } from "../OpenNowBadge";
import { JoinQueueForm } from "./JoinQueueForm";
import { forgetEntry, loadQueue } from "./queueData";
import { newcomerWait, waitText } from "./queueWait";

const cardClass =
  "grid content-start gap-4 rounded-xl border border-input bg-card p-6";

export function QueueView({ services }: { services: Service[] }) {
  const { data: state, error, reload, retry } = useLoad(loadQueue);
  const [isLeaving, setIsLeaving] = useState(false);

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
  if (!state) {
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

  const { queue, mineId } = state;
  const myIndex = queue.findIndex((e) => e.id === mineId);
  const mine = queue[myIndex];

  async function leave() {
    if (!mine) return;
    setIsLeaving(true);
    try {
      await data.removeFromQueue(mine.id);
      forgetEntry();
      reload();
    } catch {
      toast.error("Could not remove you from the queue. Please try again.");
    } finally {
      setIsLeaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
      <section aria-labelledby="queue-status" className={cardClass}>
        <h2 id="queue-status" className="text-xl">
          {mine ? "Your place" : "Right now"}
        </h2>
        <p
          aria-live="polite"
          className="font-display text-3xl leading-tight font-black italic tabular-nums md:text-4xl"
        >
          {mine
            ? waitText(myIndex, mine.estimatedWaitMin)
            : waitText(queue.length, newcomerWait(queue, services))}
        </p>
        <p className="text-muted-foreground">
          {mine
            ? `You're in the queue, ${mine.name}. We call your name when it's your turn.`
            : queue.length === 0
              ? "Nobody is waiting. Join now and you're next."
              : "This is how long a new walk-in waits."}
        </p>
        <OpenNowBadge className="self-start" />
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
