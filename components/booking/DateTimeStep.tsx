"use client";

import { ZapIcon } from "lucide-react";
import { useState } from "react";

import type { Load } from "@/components/data/useLoad";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { nextFreeSlot } from "@/lib/booking/slots";
import { formatDateLong, formatSlotLabel } from "@/lib/format";
import type { DayAvailability } from "@/lib/types";
import {
  STRIP_DAYS,
  dayToShow,
  forBarber,
  fromPickerDate,
  toPickerDate,
} from "./availability";
import { DateStrip } from "./DateStrip";
import { FullDayOptions } from "./FullDayOptions";
import { SlotGrid } from "./SlotGrid";
import { ListSkeleton, StateMessage } from "./StateMessage";

interface DateTimeStepProps {
  availability: Load<DayAvailability[]>;
  serviceId: string;
  /** False for a service that is off the menu: nobody can join a waitlist for it. */
  canWait?: boolean;
  /** "any" or a barber id. */
  barberId: string;
  barberName?: string;
  date?: string;
  time?: string;
  /** `advance` is true for the "Next available" shortcut: pick it and go on. */
  onSelect: (
    choice: { date: string; time?: string },
    options?: { advance: boolean },
  ) => void;
  /** Switch to any barber and keep the day and time. */
  onAnyBarber: () => void;
}

export function DateTimeStep({ availability, ...rest }: DateTimeStepProps) {
  if (availability.error)
    return (
      <StateMessage
        title="We couldn't load the times"
        action={
          <Button className="h-11 px-4" onClick={availability.retry}>
            Try again
          </Button>
        }
      >
        {availability.error}
      </StateMessage>
    );
  if (!availability.data) return <ListSkeleton rows={3} />;
  return <TimePicker anyDays={availability.data} {...rest} />;
}

function TimePicker({
  anyDays,
  serviceId,
  canWait = true,
  barberId,
  barberName,
  date,
  time,
  onSelect,
  onAnyBarber,
}: Omit<DateTimeStepProps, "availability"> & { anyDays: DayAvailability[] }) {
  const [now] = useState(() => new Date());
  const days = forBarber(anyDays, barberId);
  const day = dayToShow(days, date);
  const shownDate = day?.date;
  const next = nextFreeSlot(days);
  const lastDate = days.at(-1)?.date;

  if (!shownDate || !day || !lastDate)
    return (
      <StateMessage title="No times to show">
        The shop has no open days in the next 4 weeks. Call us to book.
      </StateMessage>
    );

  return (
    <div className="grid grid-cols-1 gap-6">
      {next ? (
        <Button
          variant="outline"
          className="h-auto min-h-11 justify-start border-input px-4 py-2 text-left whitespace-normal"
          onClick={() =>
            onSelect({ date: next.date, time: next.time }, { advance: true })
          }
        >
          <ZapIcon aria-hidden />
          <span>
            Next available: {formatSlotLabel(next.date, next.time, now)} with{" "}
            {barberId === "any" ? "any barber" : barberName}
          </span>
        </Button>
      ) : null}

      <div className="lg:hidden">
        <DateStrip
          // A linked or booked day past the two weeks still has to be in the strip.
          days={days.slice(0, Math.max(STRIP_DAYS, days.indexOf(day) + 1))}
          selectedDate={shownDate}
          onSelect={(d) => onSelect({ date: d })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[auto_1fr] lg:items-start">
        <div className="hidden lg:block">
          <Calendar
            key={shownDate.slice(0, 7)}
            mode="single"
            required
            selected={toPickerDate(shownDate)}
            defaultMonth={toPickerDate(shownDate)}
            onSelect={(picked) => onSelect({ date: fromPickerDate(picked) })}
            disabled={{
              before: toPickerDate(days[0]?.date ?? shownDate),
              after: toPickerDate(lastDate),
            }}
            modifiers={{
              hasTimes: days
                .filter((d) => d.slots.length > 0)
                .map((d) => toPickerDate(d.date)),
            }}
            modifiersClassNames={{
              hasTimes:
                "after:absolute after:bottom-1.5 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-current",
            }}
            className="rounded-xl border border-input [--cell-size:--spacing(11)]"
          />
        </div>

        <section
          aria-labelledby="times-heading"
          className="grid min-w-0 grid-cols-1 gap-4"
        >
          <div>
            <h2 id="times-heading" className="text-lg">
              {formatDateLong(shownDate)}
            </h2>
            <p className="text-sm text-muted-foreground">
              All times are Manila time.
            </p>
          </div>
          {day.slots.length > 0 ? (
            <SlotGrid
              slots={day.slots}
              selectedTime={
                day.slots.some((s) => s.time === time) ? time : undefined
              }
              legend={`Times on ${formatDateLong(shownDate)}`}
              onSelect={(t) => onSelect({ date: shownDate, time: t })}
            />
          ) : (
            <FullDayOptions
              serviceId={serviceId}
              canWait={canWait}
              barberId={barberId}
              barberName={barberName}
              day={day}
              time={time}
              anyDays={anyDays}
              onPickDay={(d) => onSelect({ date: d })}
              onAnyBarber={onAnyBarber}
            />
          )}
        </section>
      </div>
    </div>
  );
}
