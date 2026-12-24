"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { data } from "@/lib/data";
import { ClientRow } from "./ClientRow";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { useLoad } from "@/components/data/useLoad";

export function ClientsView() {
  const { data: clients, error, retry } = useLoad(data.listClients);
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  // Only when the whole search looks like a number: "E2" is not a search for phones with a 2.
  const digits = /^[\d\s+()-]+$/.test(needle)
    ? needle.replace(/\D/g, "").replace(/^63/, "0")
    : "";
  const shown = clients?.filter(
    (c) =>
      c.name.toLowerCase().includes(needle) ||
      (digits !== "" && c.phone.includes(digits)),
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Clients"
        description="Notes for the chair, and a block for people who keep missing bookings."
      />
      <div className="grid max-w-sm gap-1.5">
        <Label htmlFor="client-search">Find a client</Label>
        <Input
          id="client-search"
          type="search"
          placeholder="Name or phone number"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 border-input text-base"
        />
      </div>
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !shown ? (
        <ListSkeleton rows={5} />
      ) : shown.length === 0 ? (
        <EmptyNote title="No client matches.">
          Check the spelling, or clear the search to see everyone.
        </EmptyNote>
      ) : (
        <ul className="divide-y border-y" aria-label="Clients">
          {shown.map((client) => (
            <ClientRow key={client.id} client={client} />
          ))}
        </ul>
      )}
    </div>
  );
}
