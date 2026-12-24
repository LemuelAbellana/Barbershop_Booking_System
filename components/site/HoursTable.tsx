import { hoursFor } from "@/lib/booking/slots";
import { formatTime } from "@/lib/format";
import type { DayHours } from "@/lib/types";
import { cn } from "@/lib/utils";

import { WEEKDAY_NAMES } from "./weekdays";

// Monday first, Sunday last.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function HoursTable({
  hours,
  className,
}: {
  hours: DayHours[];
  className?: string;
}) {
  return (
    <table className={cn("w-full text-base tabular-nums", className)}>
      <caption className="sr-only">Opening hours</caption>
      <tbody>
        {WEEK_ORDER.map((day) => {
          const range = hoursFor(hours, day);
          return (
            <tr key={day} className="border-b last:border-b-0">
              <th scope="row" className="py-2 pr-4 text-left font-medium">
                {WEEKDAY_NAMES[day]}
              </th>
              <td className="py-2 text-right whitespace-nowrap text-muted-foreground">
                {range
                  ? `${formatTime(range.open)} to ${formatTime(range.close)}`
                  : "Closed"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
