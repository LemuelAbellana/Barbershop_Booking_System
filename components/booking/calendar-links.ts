import { shop } from "@/config/shop";
import { shopInstant } from "@/lib/format";

export interface CalendarEvent {
  title: string;
  start: Date;
  end: Date;
  location: string;
  description: string;
}

export function calendarEvent(
  booking: { date: string; time: string; durationMin: number },
  serviceName: string,
  barberName: string,
): CalendarEvent {
  const start = shopInstant(booking.date, booking.time);
  return {
    title: `${serviceName} at ${shop.name}`,
    start,
    end: new Date(start.getTime() + booking.durationMin * 60_000),
    location: `${shop.name}, ${shop.contact.address}`,
    description: `With ${barberName}. Pay at the shop. Call ${shop.contact.phone} to change it.`,
  };
}

/** "20270108T063000Z" */
const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

export function googleCalendarUrl(event: CalendarEvent): string {
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.start)}/${stamp(event.end)}`,
    details: event.description,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export function icsFile(event: CalendarEvent, uid: string): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${shop.name}//Booking//EN`,
    "BEGIN:VEVENT",
    `UID:${uid}@${shop.name.replace(/\s/g, "").toLowerCase()}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(event.end)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(event.location)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
