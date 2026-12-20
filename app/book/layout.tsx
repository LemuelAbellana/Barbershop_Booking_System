import { BookingShell } from "@/components/booking/BookingShell";

export default function BookLayout({ children }: LayoutProps<"/book">) {
  return <BookingShell>{children}</BookingShell>;
}
