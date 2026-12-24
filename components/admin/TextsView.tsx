"use client";

import {
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  SendIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useLoad } from "@/components/data/useLoad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { data } from "@/lib/data";
import { formatPhone } from "@/lib/format";
import type { Message, MessageStatus } from "@/lib/types";
import { CallLink } from "./CallLink";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { formatSentAt, MESSAGE_KINDS } from "./messageText";
import { PageHeader } from "./PageHeader";
import { toastError } from "./toastError";

const STATUS: Record<MessageStatus, { icon: LucideIcon; label: string }> = {
  queued: { icon: ClockIcon, label: "Waiting to send" },
  sending: { icon: SendIcon, label: "Sending" },
  sent: { icon: CheckIcon, label: "Sent" },
  failed: { icon: TriangleAlertIcon, label: "Failed" },
  recorded: { icon: FileTextIcon, label: "Recorded, not sent" },
};

const AUTOMATIC: [string, string][] = [
  ["Someone books", "They get a text with a private link to change or cancel."],
  ["The day before", "A reminder text goes out."],
  [
    "A booking is cancelled or moved",
    "Everyone on that day's waitlist is texted the freed time. First to book gets it.",
  ],
  [
    "A barber is out or the shop closes",
    "Each booking goes to another free barber at the same time. If nobody is free, the client is asked to pick a new time.",
  ],
  [
    `No-show number ${shop.policies.noShowLimit}`,
    "The phone number is blocked from online booking. Undoing the no-show lifts the block.",
  ],
  ["An arrived client's time ends", "The booking is marked done."],
  ...(shop.features.walkInQueue
    ? ([
        [
          "A walk-in is served",
          "A free barber takes them and that chair is held, so nobody books over it.",
        ],
        ["A walk-in becomes next", "They get a text, if they left a number."],
      ] satisfies [string, string][])
    : []),
];

const REFRESH = { refreshMs: 30_000 };

export function TextsView() {
  const {
    data: log,
    error,
    reload,
    retry,
  } = useLoad(data.listMessages, REFRESH);
  const [busyId, setBusyId] = useState<number>();

  async function sendAgain(id: number) {
    setBusyId(id);
    try {
      await data.retryMessage(id);
      toast.success("Sending it again.");
      reload();
    } catch (problem) {
      toastError(problem);
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-6">
      <PageHeader title="Texts" description="Texts to clients, newest first." />

      {log && !log.isLive ? (
        <p className="flex gap-3 rounded-xl border-2 border-foreground p-4 text-sm">
          <TriangleAlertIcon aria-hidden className="size-5 shrink-0" />
          <span>
            <strong className="font-semibold">
              Texts are not being sent yet.
            </strong>{" "}
            They are recorded here until an SMS account is connected
            (SEMAPHORE_API_KEY).
          </span>
        </p>
      ) : null}

      <details className="border-y">
        <summary className="flex min-h-11 cursor-pointer items-center font-medium">
          What happens by itself
        </summary>
        <dl className="grid gap-3 pt-1 pb-4 text-sm">
          {AUTOMATIC.map(([event, result]) => (
            <div key={event}>
              <dt className="font-medium">{event}</dt>
              <dd className="text-muted-foreground">{result}</dd>
            </div>
          ))}
        </dl>
      </details>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !log ? (
        <ListSkeleton rows={5} />
      ) : log.messages.length === 0 ? (
        <EmptyNote title="No texts yet.">
          The first booking puts one here.
        </EmptyNote>
      ) : (
        <ul aria-label="Texts" className="divide-y border-y">
          {log.messages.map((message) => (
            <TextRow
              key={message.id}
              message={message}
              isBusy={busyId === message.id}
              onSendAgain={() => sendAgain(message.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function TextRow({
  message,
  isBusy,
  onSendAgain,
}: {
  message: Message;
  isBusy: boolean;
  onSendAgain: () => void;
}) {
  const { icon: Icon, label } = STATUS[message.status];
  return (
    <li className="grid gap-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{MESSAGE_KINDS[message.kind]}</p>
        <Badge variant="outline" className="h-6 border-input px-2 text-xs">
          <Icon aria-hidden />
          {label}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground tabular-nums">
        {formatSentAt(message.createdAt)}
      </p>
      <p className="max-w-prose text-sm [overflow-wrap:anywhere]">
        {message.body}
      </p>
      {message.error ? (
        <p className="text-sm [overflow-wrap:anywhere] text-muted-foreground">
          {message.status === "recorded" ? "Not sent" : "Why it failed"}:{" "}
          {message.error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {message.status === "failed" ? (
          <Button className="h-11 px-4" disabled={isBusy} onClick={onSendAgain}>
            Send again
            <span className="sr-only"> to {formatPhone(message.phone)}</span>
          </Button>
        ) : null}
        <CallLink phone={message.phone} />
      </div>
    </li>
  );
}
