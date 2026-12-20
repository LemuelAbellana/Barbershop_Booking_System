import type { Metadata } from "next";

import { BarbersView } from "@/components/admin/BarbersView";

export const metadata: Metadata = { title: "Barbers" };

export default function AdminBarbersPage() {
  return <BarbersView />;
}
