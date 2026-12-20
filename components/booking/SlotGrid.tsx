import { CheckIcon } from "lucide-react";

import { groupByPeriod, type Period } from "@/lib/booking/slots";
import { formatTime } from "@/lib/format";
import type { AvailableSlot } from "@/lib/types";

const PERIOD_LABEL: Record<Period, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

interface SlotGridProps {
  slots: AvailableSlot[];
  selectedTime: string | undefined;
  /** Names the day for screen readers, like "Times on Saturday, January 9". */
  legend: string;
  onSelect: (time: string) => void;
}

/** Times grouped by part of the day. Arrow keys move through all of them as one radio group. */
export function SlotGrid({
  slots,
  selectedTime,
  legend,
  onSelect,
}: SlotGridProps) {
  return (
    <fieldset className="grid min-w-0 gap-4">
      <legend className="sr-only">{legend}</legend>
      {groupByPeriod(slots).map(({ period, slots: inPeriod }) => (
        <div key={period}>
          <h3 className="mb-2 text-sm text-muted-foreground">
            {PERIOD_LABEL[period]}
          </h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2">
            {inPeriod.map(({ time }) => (
              <label
                key={time}
                className="group flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-input bg-card px-2 text-sm font-medium whitespace-nowrap tabular-nums transition-colors not-has-checked:hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name="time"
                  value={time}
                  className="sr-only"
                  checked={selectedTime === time}
                  onChange={() => onSelect(time)}
                />
                <CheckIcon
                  aria-hidden
                  className="hidden size-4 group-has-checked:block"
                />
                {formatTime(time)}
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
