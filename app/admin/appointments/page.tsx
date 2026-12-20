import type { Metadata } from "next";

import { AppointmentsView } from "@/components/admin/AppointmentsView";

export const metadata: Metadata = { title: "Appointments" };

export default function AdminAppointmentsPage() {
  return <AppointmentsView />;
}
