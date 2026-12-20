import { BookingShell } from "@/components/booking/BookingShell";

export default function BookingLayout({ children }: LayoutProps<"/booking">) {
  return <BookingShell>{children}</BookingShell>;
}
