import { StarIcon, UsersIcon } from "lucide-react";
import { useState } from "react";

import type { Load } from "@/components/data/useLoad";
import { PhotoPlaceholder } from "@/components/site/PhotoPlaceholder";
import { Button } from "@/components/ui/button";
import { nextFreeSlot } from "@/lib/booking/slots";
import { formatSlotLabel } from "@/lib/format";
import type { Barber, DayAvailability } from "@/lib/types";
import { ChoiceCard } from "./ChoiceCard";
import { ListSkeleton, StateMessage } from "./StateMessage";

interface BarberStepProps {
  /** Only barbers who do the chosen service. */
  barbers: Barber[];
  /** Days with any barber for the chosen service. */
  availability: Load<DayAvailability[]>;
  /** "any" or a barber id. */
  selectedId: string;
  onSelect: (barberId: string) => void;
}

export function BarberStep({ availability, ...rest }: BarberStepProps) {
  if (availability.error)
    return (
      <StateMessage
        title="We couldn't load the barbers' times"
        action={
          <Button className="h-11 px-4" onClick={availability.retry}>
            Try again
          </Button>
        }
      >
        {availability.error}
      </StateMessage>
    );
  if (!availability.data) return <ListSkeleton />;
  return <BarberList days={availability.data} {...rest} />;
}

function BarberList({
  barbers,
  days,
  selectedId,
  onSelect,
}: Omit<BarberStepProps, "availability"> & { days: DayAvailability[] }) {
  const [now] = useState(() => new Date());
  const nextFree = (barberId?: string) => {
    const slot = nextFreeSlot(days, barberId);
    return slot
      ? `Next free: ${formatSlotLabel(slot.date, slot.time, now)}`
      : "No free times in the next 4 weeks";
  };

  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="sr-only">Barber</legend>
      <ChoiceCard
        name="barber"
        value="any"
        checked={selectedId === "any"}
        onChange={() => onSelect("any")}
      >
        <span className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-lg border border-current"
          >
            <UsersIcon className="size-6" />
          </span>
          <span>
            <span className="block font-semibold">
              Any available barber · most times
            </span>
            <span className="block text-sm opacity-80">{nextFree()}</span>
          </span>
        </span>
      </ChoiceCard>
      {barbers.map((barber) => (
        <ChoiceCard
          key={barber.id}
          name="barber"
          value={barber.id}
          checked={selectedId === barber.id}
          onChange={() => onSelect(barber.id)}
        >
          <span className="flex items-center gap-3">
            <PhotoPlaceholder
              alt={`${barber.name}, photo coming soon`}
              ratio="1 / 1"
              className="size-14 shrink-0 rounded-lg"
            />
            <span>
              <span className="block font-semibold">{barber.name}</span>
              <span className="block text-sm opacity-80">
                {barber.specialty}
              </span>
              <span className="flex items-center gap-1 text-sm tabular-nums opacity-80">
                <StarIcon aria-hidden className="size-3.5 fill-current" />
                {barber.rating} ({barber.reviewCount})
              </span>
              <span className="block text-sm opacity-80">
                {nextFree(barber.id)}
              </span>
            </span>
          </span>
        </ChoiceCard>
      ))}
    </fieldset>
  );
}
