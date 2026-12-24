import type { Metadata } from "next";

import { TextsView } from "@/components/admin/TextsView";

export const metadata: Metadata = { title: "Texts" };

export default function AdminTextsPage() {
  return <TextsView />;
}
