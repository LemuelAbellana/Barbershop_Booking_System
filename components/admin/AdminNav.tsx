"use client";

import {
  CalendarDaysIcon,
  ClockIcon,
  ContactIcon,
  ListChecksIcon,
  MessageSquareTextIcon,
  ScissorsIcon,
  SettingsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Today", icon: CalendarDaysIcon },
  { href: "/admin/appointments", label: "Appointments", icon: ListChecksIcon },
  { href: "/admin/hours", label: "Hours", icon: ClockIcon },
  { href: "/admin/texts", label: "Texts", icon: MessageSquareTextIcon },
  { href: "/admin/services", label: "Services", icon: ScissorsIcon },
  { href: "/admin/barbers", label: "Barbers", icon: UsersIcon },
  { href: "/admin/clients", label: "Clients", icon: ContactIcon },
  { href: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin">
      <ul className="grid gap-1">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const isCurrent =
            href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  isCurrent
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "hover:bg-sidebar-accent",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
