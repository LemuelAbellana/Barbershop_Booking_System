"use client";

import {
  CheckIcon,
  MessageSquareWarningIcon,
  UserXIcon,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { LinkButton } from "@/components/site/LinkButton";
import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import { formatDate, formatPhone, formatTime } from "@/lib/format";
import type { Attention, Barber, Booking } from "@/lib/types";
import { CallLink } from "./CallLink";
import { formatSentAt, MESSAGE_KINDS } from "./messageText";
import { toastError } from "./toastError";
import { UnmarkedList } from "./UnmarkedList";

/** Closing a whole day can put dozens of clients here. */
const SHOWN = 5;

interface NeedsYouProps {
  items: Attention[];
  barbers: Barber[];
  today: string;
  /** Called after a fix, so the page loads again. */
  onFixed: () => void;
}

const keyOf = (item: Attention) =>
  item.kind === "text-failed"
    ? `text-${item.message.id}`
    : `${item.kind}-${item.booking.id}`;

/** The exceptions only: each says why in plain words and has its fix right there. */
export function NeedsYou({ items, barbers, today, onFixed }: NeedsYouProps) {
  const [busyKey, setBusyKey] = useState<string>();
  const [showAll, setShowAll] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  function saved() {
    // The fixed row goes away, so keep keyboard users here.
    wrapper.current?.focus();
    onFixed();
  }

  async function fix(key: string, action: () => Promise<unknown>) {
    setBusyKey(key);
    try {
      await action();
      saved();
    } catch (error) {
      toastError(error);
    } finally {
      setBusyKey(undefined);
    }
  }

  const barberName = (id: string) =>
    barbers.find((b) => b.id === id)?.name ?? "The barber";
  const when = (b: Booking) =>
    `${b.date === today ? "Today" : formatDate(b.date)}, ${formatTime(b.time)}`;

  // These can't be handled in one sweep, so they sit on top.
  const urgent = items.flatMap((i) => (i.kind === "unmarked" ? [] : [i]));
  const unmarked = items.flatMap((i) =>
    i.kind === "unmarked" ? [i.booking] : [],
  );

  function row(item: Exclude<Attention, { kind: "unmarked" }>) {
    const key = keyOf(item);
    const isBusy = busyKey === key;

    if (item.kind === "barber-off" || item.kind === "shop-closed") {
      const { booking } = item;
      return (
        <Row
          key={key}
          icon={UserXIcon}
          title={`${booking.customerName} needs a new time`}
          reason={`${when(booking)}. ${
            item.kind === "barber-off"
              ? `${barberName(booking.barberId)} is off and nobody else is free.`
              : "That is outside your opening hours now."
          }`}
        >
          <CallLink phone={booking.phone} variant="default" short />
          <LinkButton
            href={`/booking/${booking.id}`}
            variant={booking.phone ? "outline" : "default"}
            className="px-4 text-sm font-medium"
          >
            Move booking
            <span className="sr-only">, {booking.customerName}</span>
          </LinkButton>
        </Row>
      );
    }

    const { message } = item;
    return (
      <Row
        key={key}
        icon={MessageSquareWarningIcon}
        title={`A text to ${formatPhone(message.phone)} didn't send`}
        reason={`${MESSAGE_KINDS[message.kind]}. Written ${formatSentAt(message.createdAt)}.`}
      >
        <Button
          className="h-11 px-4"
          disabled={isBusy}
          onClick={() =>
            fix(key, async () => {
              await data.retryMessage(message.id);
              toast.success("Sending it again.");
            })
          }
        >
          Send again
          <span className="sr-only"> to {formatPhone(message.phone)}</span>
        </Button>
        <CallLink phone={message.phone} variant="outline" short />
      </Row>
    );
  }

  return (
    <div ref={wrapper} tabIndex={-1} className="rounded-xl">
      {items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckIcon aria-hidden className="size-4" />
          Nothing needs you.
        </p>
      ) : (
        <section
          aria-labelledby="needs-heading"
          className="rounded-xl border-2 border-foreground"
        >
          <h2
            id="needs-heading"
            className="border-b-2 border-foreground px-4 py-3 text-xl"
          >
            Needs you <span className="tabular-nums">({items.length})</span>
          </h2>
          <ul className="divide-y">
            {(showAll ? urgent : urgent.slice(0, SHOWN)).map(row)}
            {urgent.length > SHOWN ? (
              <li>
                <Button
                  variant="ghost"
                  className="h-11 w-full rounded-none"
                  aria-expanded={showAll}
                  onClick={() => setShowAll((all) => !all)}
                >
                  {showAll ? "Show fewer" : `Show all ${urgent.length}`}
                </Button>
              </li>
            ) : null}
            {unmarked.length > 0 ? (
              <UnmarkedList
                bookings={unmarked}
                // Today's rows drop the word "Today" so each stays on one line.
                describe={(b) =>
                  `${b.date === today ? formatTime(b.time) : when(b)} with ${barberName(b.barberId)}`
                }
                onSaved={saved}
              />
            ) : null}
          </ul>
        </section>
      )}
    </div>
  );
}

function Row({
  icon: Icon,
  title,
  reason,
  children,
}: {
  icon: LucideIcon;
  title: string;
  reason: string;
  children: ReactNode;
}) {
  return (
    <li className="grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center md:gap-6">
      <div className="flex gap-3">
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{reason}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-8 md:pl-0">{children}</div>
    </li>
  );
}
