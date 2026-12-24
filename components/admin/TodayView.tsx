"use client";

import { UserXIcon } from "lucide-react";
import { useState } from "react";

import { useLoad } from "@/components/data/useLoad";
import { Button } from "@/components/ui/button";
import { shop } from "@/config/shop";
import { data } from "@/lib/data";
import {
  formatDateLong,
  formatPrice,
  toShopDate,
  toShopTime,
  weekdayOf,
} from "@/lib/format";
import { BarberStatsTable } from "./BarberStatsTable";
import { BarberTimeline } from "./BarberTimeline";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { NeedsYou } from "./NeedsYou";
import { NextClientCard } from "./NextClientCard";
import { PageHeader } from "./PageHeader";
import { QueuePanel } from "./QueuePanel";
import { TimeOffDialog } from "./TimeOffDialog";

const REFRESH = { refreshMs: 30_000 };

async function loadToday() {
  const now = new Date();
  const today = toShopDate(now);
  const [bookings, stats, barbers, services, attention, queue, timeOff] =
    await Promise.all([
      data.listAppointments({ from: today, to: today }),
      data.getBarberStats(today),
      data.getBarbers(),
      data.getServices(),
      data.getAttention(),
      shop.features.walkInQueue ? data.getQueue() : undefined,
      data.listTimeOff(),
    ]);
  return {
    today,
    now: toShopTime(now),
    bookings: bookings
      .filter((b) => b.status !== "cancelled")
      .sort((a, b) => a.time.localeCompare(b.time)),
    stats,
    barbers,
    services,
    attention,
    queue,
    offToday: barbers
      .filter(
        (barber) =>
          barber.daysOff.includes(weekdayOf(today)) ||
          timeOff.some(
            (t) =>
              t.date === today &&
              (t.barberId === barber.id || t.barberId === "shop"),
          ),
      )
      .map((barber) => barber.id),
  };
}

export function TodayView() {
  const { data: today, error, reload, retry } = useLoad(loadToday, REFRESH);
  const [isAddingTimeOff, setIsAddingTimeOff] = useState(false);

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

  // Bookings listed under Needs you are not the next client.
  const stuck = new Set(
    today.attention.flatMap((a) =>
      a.kind === "text-failed" ? [] : [a.booking.id],
    ),
  );
  const left = today.bookings.filter(
    (b) =>
      (b.status === "confirmed" || b.status === "arrived") && !stuck.has(b.id),
  );
  const revenue = today.stats.reduce((sum, s) => sum + s.revenue, 0);

  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <PageHeader
          title="Today"
          description={formatDateLong(today.today)}
          actions={
            <Button
              variant="outline"
              className="h-11 border-input px-4"
              onClick={() => setIsAddingTimeOff(true)}
            >
              <UserXIcon aria-hidden data-icon="inline-start" />
              Barber out today
            </Button>
          }
        />
        <p className="flex flex-wrap gap-x-4 gap-y-1 border-y py-3 text-sm text-muted-foreground md:gap-x-8">
          <Figure value={left.length}>
            {left.length === 1 ? "booking left" : "bookings left"}
          </Figure>
          <Figure value={formatPrice(revenue)}>booked</Figure>
          {today.queue ? (
            <Figure value={today.queue.entries.length}>waiting</Figure>
          ) : null}
        </p>
      </div>

      <div className="grid max-w-3xl grid-cols-1 gap-8">
        <NeedsYou
          items={today.attention}
          barbers={today.barbers}
          today={today.today}
          onFixed={reload}
        />
        {today.bookings.length === 0 ? (
          <EmptyNote title="No bookings today.">
            Walk-ins are still welcome. New bookings show up here.
          </EmptyNote>
        ) : (
          <NextClientCard
            booking={left[0]}
            barbers={today.barbers}
            services={today.services}
            onUpdated={reload}
          />
        )}
        {today.queue ? (
          <QueuePanel
            queue={today.queue}
            barbers={today.barbers}
            services={today.services}
            onChanged={reload}
          />
        ) : null}
      </div>

      {today.bookings.length === 0 ? null : (
        <>
          <div aria-hidden className="slash-divider" />
          <BarberTimeline
            barbers={today.barbers}
            bookings={today.bookings}
            services={today.services}
            offToday={today.offToday}
            now={today.now}
            stuck={stuck}
            onUpdated={reload}
          />
          <BarberStatsTable barbers={today.barbers} stats={today.stats} />
        </>
      )}

      <TimeOffDialog
        open={isAddingTimeOff}
        barbers={today.barbers}
        today={today.today}
        startToday
        onClose={() => setIsAddingTimeOff(false)}
        onSaved={reload}
      />
    </div>
  );
}

function Figure({
  value,
  children,
}: {
  value: string | number;
  children: string;
}) {
  return (
    <span>
      <span className="font-display text-xl font-black text-foreground italic tabular-nums sm:text-2xl">
        {value}
      </span>{" "}
      {children}
    </span>
  );
}
