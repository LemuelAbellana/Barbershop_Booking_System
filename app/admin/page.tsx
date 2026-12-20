import type { Metadata } from "next";

import { TodayView } from "@/components/admin/TodayView";

export const metadata: Metadata = { title: "Today" };

export default function AdminTodayPage() {
  return <TodayView />;
}
