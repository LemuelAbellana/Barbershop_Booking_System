"use client";

import { StarIcon } from "lucide-react";

import { PhotoPlaceholder } from "@/components/site/PhotoPlaceholder";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { data } from "@/lib/data";
import { formatRating, formatTime } from "@/lib/format";
import { type Barber, onMenu } from "@/lib/types";
import { EmptyNote } from "./EmptyNote";
import { ErrorState } from "./ErrorState";
import { ListSkeleton } from "./ListSkeleton";
import { PageHeader } from "./PageHeader";
import { useLoad } from "@/components/data/useLoad";

const WEEK = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

const loadBarbers = async () => {
  const [barbers, services] = await Promise.all([
    data.getBarbers(),
    data.getServices(),
  ]);
  return { barbers, services };
};

export function BarbersView() {
  const { data: loaded, error, retry } = useLoad(loadBarbers);
  const doneBy = (barber: Barber) =>
    onMenu(loaded?.services ?? []).filter((s) =>
      barber.serviceIds.includes(s.id),
    );

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Barbers"
        description="Profiles, what each barber does and the days they work. Change who does what under Services."
      />
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !loaded ? (
        <ListSkeleton rows={3} />
      ) : loaded.barbers.length === 0 ? (
        <EmptyNote title="No barbers yet." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {loaded.barbers.map((barber) => (
            <li key={barber.id}>
              <Card className="h-full">
                <PhotoPlaceholder
                  alt={`Photo of ${barber.name} coming soon`}
                  ratio="16 / 6"
                />
                <CardHeader>
                  <h2 className="text-xl">{barber.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {barber.specialty}
                  </p>
                </CardHeader>
                <CardContent className="grid gap-4 text-sm">
                  <p>{barber.bio}</p>
                  <p className="flex items-center gap-1.5">
                    <StarIcon aria-hidden className="size-4" />
                    <span className="font-medium">
                      {formatRating(barber.rating)}
                    </span>
                    <span className="text-muted-foreground">
                      from {barber.reviewCount} reviews
                    </span>
                  </p>
                  <div>
                    <h3 className="mb-1 text-sm">Does</h3>
                    <ul className="flex flex-wrap gap-1.5">
                      {doneBy(barber).map(({ id, name }) => (
                        <li
                          key={id}
                          className="rounded-full border border-input px-2.5 py-1 text-xs"
                        >
                          {name}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="mb-1 text-sm">Works</h3>
                    <ul className="flex flex-wrap gap-1.5">
                      {WEEK.map(({ day, label }) => (
                        <li
                          key={day}
                          className="rounded-md border border-input px-2 py-1 text-xs"
                        >
                          {label}: {barber.daysOff.includes(day) ? "off" : "in"}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-muted-foreground">
                      Lunch from {formatTime(barber.lunchStart)}, one hour.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
