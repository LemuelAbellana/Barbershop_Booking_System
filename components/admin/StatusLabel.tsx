import {
  BanIcon,
  CalendarCheckIcon,
  CircleCheckIcon,
  UserCheckIcon,
  UserXIcon,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { BookingStatus } from "@/lib/types";

export const STATUS_LABELS: Record<BookingStatus, string> = {
  confirmed: "Confirmed",
  arrived: "Arrived",
  done: "Done",
  "no-show": "No-show",
  cancelled: "Cancelled",
};

const ICONS: Record<BookingStatus, LucideIcon> = {
  confirmed: CalendarCheckIcon,
  arrived: UserCheckIcon,
  done: CircleCheckIcon,
  "no-show": UserXIcon,
  cancelled: BanIcon,
};

/** Status as an icon and a word, never colour alone. */
export function StatusLabel({ status }: { status: BookingStatus }) {
  const Icon = ICONS[status];
  return (
    <Badge variant="outline" className="h-6 border-input px-2 text-xs">
      <Icon aria-hidden />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
