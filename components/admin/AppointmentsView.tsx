"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { data } from "@/lib/data";
import {
  addDays,
  formatDate,
  formatTime,
  minutesOf,
  timeOf,
  weekdayOf,
} from "@/lib/format";
import {
  BOOKING_STATUSES,
  type Booking,
  type BookingStatus,
} from "@/lib/types";
import { AppointmentDetail } from "./AppointmentDetail";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { FilterChips } from "./FilterChips";
import { FilterSelect } from "./FilterSelect";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { STATUS_LABELS, StatusLabel } from "./StatusLabel";
import { useCatalog } from "@/components/data/useCatalog";
import { useLoad } from "@/components/data/useLoad";
import { useToday } from "./useToday";

type Span = "day" | "week";

const SPANS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
] as const;

/** Weeks start on Monday. */
const weekStart = (date: string) => addDays(date, -((weekdayOf(date) + 6) % 7));

export function AppointmentsView() {
  const today = useToday();
  return today ? (
    <AppointmentsBoard today={today} />
  ) : (
    <>
      <PageHeader title="Appointments" />
      <ListSkeleton rows={5} />
    </>
  );
}

function AppointmentsBoard({ today }: { today: string }) {
  const [span, setSpan] = useState<Span>("day");
  const [picked, setPicked] = useState<string>();
  const anchor = picked ?? today;
  const [barberId, setBarberId] = useState("all");
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string>();

  const from = span === "day" ? anchor : weekStart(anchor);
  const to = span === "day" ? anchor : addDays(from, 6);
  const step = span === "day" ? 1 : 7;

  const loadList = useCallback(
    () =>
      data.listAppointments({
        from,
        to,
        ...(barberId === "all" ? {} : { barberId }),
      }),
    [from, to, barberId],
  );
  const list = useLoad(loadList);
  const catalog = useCatalog();

  const lookups = catalog.data;
  const error = list.error ?? catalog.error;
  const bookings = list.data
    ?.filter((b) => (status === "all" ? true : b.status === status))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const days = bookings ? [...new Set(bookings.map((b) => b.date))] : [];

  const title =
    span === "day"
      ? formatDate(from)
      : `${formatDate(from)} to ${formatDate(to)}`;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Appointments"
        description="Every booking, by day or week."
      />

      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <FilterChips
            label="Show"
            options={[...SPANS]}
            value={span}
            onChange={setSpan}
          />
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-11 border-input"
              aria-label={span === "day" ? "Previous day" : "Previous week"}
              onClick={() => setPicked(addDays(anchor, -step))}
            >
              <ChevronLeftIcon aria-hidden />
            </Button>
            <Button
              variant="outline"
              className="h-11 border-input px-4"
              onClick={() => setPicked(undefined)}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-11 border-input"
              aria-label={span === "day" ? "Next day" : "Next week"}
              onClick={() => setPicked(addDays(anchor, step))}
            >
              <ChevronRightIcon aria-hidden />
            </Button>
          </div>
        </div>
        <div className="grid max-w-md grid-cols-2 gap-3">
          <FilterSelect
            id="filter-barber"
            label="Barber"
            options={[
              { value: "all", label: "All barbers" },
              ...(catalog.data?.barbers ?? []).map((b) => ({
                value: b.id,
                label: b.name,
              })),
            ]}
            value={barberId}
            onChange={setBarberId}
          />
          <FilterSelect
            id="filter-status"
            label="Status"
            options={[
              { value: "all", label: "Any status" },
              ...BOOKING_STATUSES.map((s) => ({
                value: s,
                label: STATUS_LABELS[s],
              })),
            ]}
            value={status}
            onChange={setStatus}
          />
        </div>
      </div>

      <h2 className="text-xl" aria-live="polite">
        {title}
      </h2>

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            list.retry();
            catalog.retry();
          }}
        />
      ) : !bookings || !lookups ? (
        <ListSkeleton rows={5} />
      ) : bookings.length === 0 ? (
        <EmptyNote title="No bookings match.">
          Try another day, or set the filters back to all barbers and any
          status.
        </EmptyNote>
      ) : (
        <div className="grid gap-6">
          {days.map((date) => (
            <section key={date} aria-label={formatDate(date)}>
              {span === "week" ? (
                <h3 className="mb-2 text-base">{formatDate(date)}</h3>
              ) : null}
              <ul className="divide-y border-y">
                {bookings
                  .filter((b) => b.date === date)
                  .map((booking) => (
                    <BookingRow
                      key={booking.id}
                      booking={booking}
                      serviceName={
                        lookups.services.find((s) => s.id === booking.serviceId)
                          ?.name
                      }
                      barberName={
                        lookups.barbers.find((b) => b.id === booking.barberId)
                          ?.name
                      }
                      onOpen={() => setSelectedId(booking.id)}
                    />
                  ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <AppointmentDetail
        booking={list.data?.find((b) => b.id === selectedId)}
        barbers={catalog.data?.barbers ?? []}
        services={catalog.data?.services ?? []}
        onClose={() => setSelectedId(undefined)}
        onUpdated={list.reload}
      />
    </div>
  );
}

function BookingRow({
  booking,
  serviceName,
  barberName,
  onOpen,
}: {
  booking: Booking;
  serviceName: string | undefined;
  barberName: string | undefined;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 text-left transition-colors hover:bg-muted"
      >
        <span className="w-20 shrink-0 self-start pt-0.5 text-sm font-semibold whitespace-nowrap tabular-nums sm:w-40">
          {formatTime(booking.time)}
          <span className="hidden sm:inline">
            {" - "}
            {formatTime(timeOf(minutesOf(booking.time) + booking.durationMin))}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{booking.customerName}</span>
          <span className="block text-sm text-muted-foreground">
            {serviceName} with {barberName}
          </span>
        </span>
        <StatusLabel status={booking.status} />
      </button>
    </li>
  );
}
