import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import type { Barber, BarberStats } from "@/lib/types";

export function BarberStatCards({
  barbers,
  stats,
}: {
  barbers: Barber[];
  stats: BarberStats[];
}) {
  return (
    <section aria-labelledby="stats-heading">
      <h2 id="stats-heading" className="mb-3 text-lg">
        Per barber
      </h2>
      <ul className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {barbers.map((barber) => {
          const stat = stats.find((s) => s.barberId === barber.id);
          return (
            <li key={barber.id}>
              <Card size="sm" className="h-full">
                <CardHeader>
                  <CardTitle className="font-display text-base font-black uppercase italic">
                    {barber.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Bookings
                      </dt>
                      <dd className="text-lg font-semibold tabular-nums">
                        {stat?.bookings ?? 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Revenue</dt>
                      <dd className="text-lg font-semibold tabular-nums">
                        {formatPrice(stat?.revenue ?? 0)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        No-shows
                      </dt>
                      <dd className="text-lg font-semibold tabular-nums">
                        {stat?.noShows ?? 0}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
