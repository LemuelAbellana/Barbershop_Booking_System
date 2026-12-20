"use client";

import { BanIcon, ShieldCheckIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { data } from "@/lib/data";
import { formatDate, formatPhone } from "@/lib/format";
import type { Client } from "@/lib/types";

const failed = (error: unknown) =>
  toast.error(
    error instanceof Error ? error.message : "Couldn't save. Try again.",
  );

export function ClientRow({ client: initial }: { client: Client }) {
  const [client, setClient] = useState(initial);
  const [note, setNote] = useState(initial.note ?? "");
  const [isSaving, setIsSaving] = useState(false);

  async function toggleBlocked() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const updated = await data.setClientBlocked(client.id, !client.isBlocked);
      setClient(updated);
      toast.success(
        updated.isBlocked
          ? `${updated.name} is blocked.`
          : `${updated.name} is unblocked.`,
      );
    } catch (error) {
      failed(error);
    } finally {
      setIsSaving(false);
    }
  }

  async function saveNote() {
    setIsSaving(true);
    try {
      const updated = await data.setClientNote(client.id, note);
      setClient(updated);
      setNote(updated.note ?? "");
      toast.success("Note saved.");
    } catch (error) {
      failed(error);
    } finally {
      setIsSaving(false);
    }
  }

  const noteId = `note-${client.id}`;
  return (
    <li className="grid gap-3 rounded-xl border border-input p-4 md:grid-cols-[1fr_1.2fr] md:gap-6">
      <div className="grid content-start gap-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {client.name}
          {client.isBlocked ? (
            <span className="inline-flex h-6 items-center gap-1 rounded-full border border-input px-2 text-xs">
              <BanIcon aria-hidden className="size-3" />
              Blocked
            </span>
          ) : null}
        </p>
        <a
          href={`tel:${client.phone}`}
          className="inline-flex min-h-11 w-fit items-center text-sm underline underline-offset-4"
        >
          {formatPhone(client.phone)}
        </a>
        <p className="text-sm text-muted-foreground">
          {client.visits} {client.visits === 1 ? "visit" : "visits"}
          {client.lastVisit ? `, last on ${formatDate(client.lastVisit)}` : ""}
        </p>
        <Button
          variant={client.isBlocked ? "default" : "outline"}
          aria-pressed={client.isBlocked}
          className="mt-2 h-11 w-fit border-input px-4"
          onClick={toggleBlocked}
        >
          {client.isBlocked ? (
            <ShieldCheckIcon aria-hidden data-icon="inline-start" />
          ) : (
            <BanIcon aria-hidden data-icon="inline-start" />
          )}
          {client.isBlocked ? "Unblock" : "Block"}
          <span className="sr-only"> {client.name}</span>
        </Button>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor={noteId}>Note for {client.name}</Label>
        <Textarea
          id={noteId}
          rows={2}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="border-input text-base"
        />
        <Button
          variant="outline"
          className="h-11 w-fit border-input px-4"
          disabled={isSaving || note.trim() === (client.note ?? "")}
          onClick={saveNote}
        >
          Save note
        </Button>
      </div>
    </li>
  );
}
