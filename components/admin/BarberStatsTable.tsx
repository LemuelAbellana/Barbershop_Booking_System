import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/format";
import type { Barber, BarberStats } from "@/lib/types";

export function BarberStatsTable({
  barbers,
  stats,
}: {
  barbers: Barber[];
  stats: BarberStats[];
}) {
  return (
    <section aria-labelledby="stats-heading">
      <h2 id="stats-heading" className="mb-2 text-xl">
        Per barber
      </h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Barber</TableHead>
            <TableHead className="text-right">Bookings</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">No-shows</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {barbers.map((barber) => {
            const stat = stats.find((s) => s.barberId === barber.id);
            return (
              <TableRow key={barber.id}>
                <TableCell className="font-medium">{barber.name}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {stat?.bookings ?? 0}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPrice(stat?.revenue ?? 0)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {stat?.noShows ?? 0}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}
