import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { formatWeekdayShort } from "@/lib/format";
import type { DayAvailability } from "@/lib/types";
import { dayNumber } from "./availability";

interface DateStripProps {
  days: DayAvailability[];
  selectedDate: string;
  onSelect: (date: string) => void;
}

export function DateStrip({ days, selectedDate, onSelect }: DateStripProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const chip = el?.querySelector("input:checked")?.parentElement;
    if (el && chip)
      el.scrollLeft = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2;
  }, [selectedDate]);

  const scrollBy = (direction: 1 | -1) => {
    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    box.current?.scrollBy({
      left: direction * 200,
      behavior: isReduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        className="size-11 shrink-0 border-input"
        aria-label="Earlier days"
        onClick={() => scrollBy(-1)}
      >
        <ChevronLeftIcon aria-hidden />
      </Button>
      <fieldset className="min-w-0 flex-1">
        <legend className="sr-only">Date</legend>
        <div
          ref={box}
          className="relative flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto py-1"
        >
          {days.map((day, i) => (
            <label
              key={day.date}
              className="group flex min-h-20 w-16 shrink-0 cursor-pointer snap-start flex-col items-center justify-center gap-0.5 rounded-lg border border-input bg-card text-sm transition-colors not-has-checked:hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <input
                type="radio"
                name="date"
                value={day.date}
                className="sr-only"
                disabled={day.status === "closed"}
                checked={selectedDate === day.date}
                onChange={() => onSelect(day.date)}
              />
              <span className="text-xs font-medium">
                {i === 0 ? "Today" : formatWeekdayShort(day.date)}
              </span>
              <span className="font-display text-xl italic tabular-nums">
                {dayNumber(day.date)}
              </span>
              {day.slots.length > 0 ? (
                <>
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-current"
                  />
                  <span className="sr-only">, times available</span>
                </>
              ) : (
                <span className="text-xs line-through">
                  {day.status === "closed" ? "Closed" : "Full"}
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <Button
        variant="outline"
        size="icon"
        className="size-11 shrink-0 border-input"
        aria-label="Later days"
        onClick={() => scrollBy(1)}
      >
        <ChevronRightIcon aria-hidden />
      </Button>
    </div>
  );
}
