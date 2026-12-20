"use client";

import { shop } from "@/config/shop";
import { data } from "@/lib/data";
import { formatDateLong, toShopDate, weekdayOf } from "@/lib/format";
import { BarberStatCards } from "./BarberStatCards";
import { BarberTimeline } from "./BarberTimeline";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { NextClientCard } from "./NextClientCard";
import { PageHeader } from "./PageHeader";
import { QueuePanel } from "./QueuePanel";
import { useLoad } from "@/components/data/useLoad";

async function loadToday() {
  const today = toShopDate(new Date());
  const [bookings, stats, barbers, services] = await Promise.all([
    data.listAppointments({ from: today, to: today }),
    data.getBarberStats(today),
    data.getBarbers(),
    data.getServices(),
  ]);
  return {
    today,
    bookings: bookings.filter((b) => b.status !== "cancelled"),
    stats,
    barbers,
    services,
  };
}

export function TodayView() {
  const { data: today, error, reload, retry } = useLoad(loadToday);

  if (error) {
    return (
      <>
        <PageHeader title="Today" />
        <ErrorState message={error} onRetry={retry} />
      </>
    );
  }
  if (!today) {
    return (
      <>
        <PageHeader title="Today" />
        <ListSkeleton rows={5} />
      </>
    );
  }

  const next = [...today.bookings]
    .sort((a, b) => a.time.localeCompare(b.time))
    .find((b) => b.status === "confirmed" || b.status === "arrived");

  return (
    <div className="grid gap-8">
      <PageHeader title="Today" description={formatDateLong(today.today)} />
      {today.bookings.length === 0 ? (
        <EmptyNote title="No bookings today.">
          Walk-ins are still welcome. New bookings show up here.
        </EmptyNote>
      ) : (
        <>
          <NextClientCard
            booking={next}
            barbers={today.barbers}
            services={today.services}
            onUpdated={reload}
          />
          <BarberStatCards barbers={today.barbers} stats={today.stats} />
          <BarberTimeline
            barbers={today.barbers}
            bookings={today.bookings}
            services={today.services}
            weekday={weekdayOf(today.today)}
            onUpdated={reload}
          />
        </>
      )}
      {shop.features.walkInQueue ? <QueuePanel /> : null}
    </div>
  );
}
