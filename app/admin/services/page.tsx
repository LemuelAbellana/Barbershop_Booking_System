import type { Metadata } from "next";

import { ServicesView } from "@/components/admin/ServicesView";

export const metadata: Metadata = { title: "Services" };

export default function AdminServicesPage() {
  return <ServicesView />;
}
