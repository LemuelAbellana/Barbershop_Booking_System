import type { Metadata } from "next";

import { HoursView } from "@/components/admin/HoursView";

export const metadata: Metadata = { title: "Hours & time off" };

export default function AdminHoursPage() {
  return <HoursView />;
}
