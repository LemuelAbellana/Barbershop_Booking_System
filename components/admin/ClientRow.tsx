"use client";

import { BanIcon, NotebookPenIcon, ShieldCheckIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { shop } from "@/config/shop";
import { data } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { Client } from "@/lib/types";
import { CallLink } from "./CallLink";
import { toastError } from "./toastError";

export function ClientRow({ client: initial }: { client: Client }) {
  const [client, setClient] = useState(initial);
  const [note, setNote] = useState(initial.note ?? "");
  const [isSaving, setIsSaving] = useState(false);
  // Most clients have no note, so the box only shows when there is one or it was asked for.
  const [hasNoteBox, setHasNoteBox] = useState(Boolean(initial.note));

  // Focus the box only when the owner just asked for it.
  const focusIfAsked = useCallback(
    (box: HTMLTextAreaElement | null) => {
      if (!initial.note) box?.focus();
    },
    [initial.note],
  );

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
      toastError(error);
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
      toastError(error);
    } finally {
      setIsSaving(false);
    }
  }

  const noteId = `note-${client.id}`;
  return (
    <li className="grid gap-3 py-4 md:grid-cols-[1fr_1.2fr] md:gap-6">
      <div className="grid content-start">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {client.name}
          {client.isBlocked ? (
            <span className="inline-flex h-6 items-center gap-1 rounded-full border border-input px-2 text-xs">
              <BanIcon aria-hidden className="size-3" />
              {client.blockedBy === "no-shows"
                ? `Blocked after ${shop.policies.noShowLimit} no-shows`
                : "Blocked"}
            </span>
          ) : null}
        </p>
        <p className="text-sm text-muted-foreground">
          {client.visits} {client.visits === 1 ? "visit" : "visits"}
          {client.lastVisit ? `, last on ${formatDate(client.lastVisit)}` : ""}
        </p>
        <CallLink phone={client.phone} className="text-sm" />
        <div className="flex flex-wrap gap-2">
          <Button
            variant={client.isBlocked ? "default" : "outline"}
            aria-pressed={client.isBlocked}
            className="h-11 border-input px-4"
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
          {hasNoteBox ? null : (
            <Button
              variant="ghost"
              className="h-11 px-4"
              onClick={() => setHasNoteBox(true)}
            >
              <NotebookPenIcon aria-hidden data-icon="inline-start" />
              Add note
              <span className="sr-only"> for {client.name}</span>
            </Button>
          )}
        </div>
      </div>
      {hasNoteBox ? (
        <div className="grid content-start gap-2">
          <Label htmlFor={noteId}>Note for {client.name}</Label>
          <Textarea
            id={noteId}
            rows={2}
            maxLength={300}
            ref={focusIfAsked}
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
      ) : null}
    </li>
  );
}
