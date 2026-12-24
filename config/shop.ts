import type { DayHours } from "@/lib/types";

export interface ShopConfig {
  name: string;
  tagline: string;
  logo: string;
  defaultTheme: "system" | "dark" | "light";
  locale: string;
  currency: string;
  timezone: string;
  contact: {
    phone: string;
    phoneHref: string;
    address: string;
    mapUrl: string;
  };
  hours: DayHours[];
  policies: {
    cancellationHours: number;
    depositPolicy: string;
    lateArrivalMinutes: number;
    /** This many no-shows blocks a client from booking online. */
    noShowLimit: number;
    /** Upcoming bookings one phone number can hold. */
    maxUpcomingBookings: number;
    payment: string;
  };
  socials: Record<"facebook" | "instagram", { label: string; url: string }>;
  features: {
    heroVideo: boolean;
    walkInQueue: boolean;
    gallery: boolean;
    reviews: boolean;
    deposits: boolean;
  };
}

const weekday = { open: "09:00", close: "20:00" };

export const shop: ShopConfig = {
  name: "Daily Grind",
  tagline: "Fresh cuts, every day.",
  logo: "/brand/daily-grind-logo.svg",
  defaultTheme: "system",
  locale: "en-PH",
  currency: "PHP",
  timezone: "Asia/Manila",
  contact: {
    phone: "0917 000 0000",
    phoneHref: "tel:+639170000000",
    address: "Molave St, Tugbok, Davao City, Davao del Sur",
    mapUrl:
      "https://www.google.com/maps/search/?api=1&query=Molave+St+Tugbok+Davao+City",
  },
  // Index = weekday, 0 is Sunday.
  hours: [
    { day: 0, open: "10:00", close: "18:00" },
    { day: 1, ...weekday },
    { day: 2, ...weekday },
    { day: 3, ...weekday },
    { day: 4, ...weekday },
    { day: 5, ...weekday },
    { day: 6, ...weekday },
  ],
  policies: {
    cancellationHours: 2,
    depositPolicy: "No deposit. You pay at the shop, in cash or by GCash.",
    lateArrivalMinutes: 10,
    noShowLimit: 3,
    maxUpcomingBookings: 3,
    payment: "Cash or GCash",
  },
  socials: {
    facebook: {
      label: "facebook.com/dailygrind",
      url: "https://facebook.com/dailygrind",
    },
    instagram: {
      label: "@dailygrind",
      url: "https://instagram.com/dailygrind",
    },
  },
  features: {
    heroVideo: false,
    walkInQueue: true,
    gallery: true,
    reviews: true,
    deposits: false,
  },
};
