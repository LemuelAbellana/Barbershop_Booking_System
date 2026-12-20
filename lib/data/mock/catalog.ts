import type { Barber, Client, QueueEntry, Service } from "@/lib/types";

const service = (
  id: string,
  name: string,
  category: Service["category"],
  durationMin: number,
  description: string,
  isPopular = false,
): Service => ({
  id,
  name,
  category,
  description,
  price: 100,
  durationMin,
  isPopular,
  depositRequired: false,
});

export const services: Service[] = [
  service(
    "regular-haircut",
    "Regular Haircut",
    "Haircuts",
    30,
    "Scissors or clippers, finished with a clean neckline.",
    true,
  ),
  service(
    "fade",
    "Fade (low / mid / high)",
    "Haircuts",
    40,
    "A smooth fade at the height you pick.",
  ),
  service(
    "kids-cut",
    "Kids Cut (12 and under)",
    "Haircuts",
    25,
    "A quick, patient cut for kids 12 and under.",
  ),
  service(
    "beard-trim",
    "Beard Trim & Line-up",
    "Beard",
    20,
    "Shaped and lined up with a sharp edge.",
  ),
  service(
    "hair-design",
    "Hair Design / Line Art",
    "Extras",
    20,
    "Lines and designs cut into the hair. Rico only.",
  ),
  service(
    "haircut-beard",
    "Haircut + Beard",
    "Combos",
    50,
    "A regular haircut with a beard trim and line-up.",
  ),
];

const withoutDesign = services
  .filter((s) => s.id !== "hair-design")
  .map((s) => s.id);
const allServices = services.map((s) => s.id);

const barber = (
  slug: string,
  name: string,
  specialty: string,
  bio: string,
  rating: number,
  reviewCount: number,
  daysOff: number[],
  lunchStart: string,
  serviceIds: string[],
): Barber => ({
  id: slug,
  slug,
  name,
  specialty,
  bio,
  rating,
  reviewCount,
  daysOff,
  lunchStart,
  serviceIds,
});

// Lunch breaks are 1 hour, started 30 minutes apart, so at most two barbers are at lunch at once.
export const barbers: Barber[] = [
  barber(
    "jun",
    "Jun",
    "Fades and tapers",
    "Jun has cut fades in Tugbok for years. Ask for a skin fade or a clean taper.",
    4.9,
    120,
    [0],
    "12:00",
    withoutDesign,
  ),
  barber(
    "mark",
    "Mark",
    "Classic cuts and kids",
    "Mark is the one to see for a classic side part, and he's patient with kids.",
    4.8,
    95,
    [1],
    "12:30",
    withoutDesign,
  ),
  barber(
    "rico",
    "Rico",
    "Hair designs and line art",
    "Rico cuts the designs and line art. Bring a photo and he'll match it.",
    4.9,
    88,
    [2],
    "13:00",
    allServices,
  ),
  barber(
    "paolo",
    "Paolo",
    "Beard trims and line-ups",
    "Paolo takes his time on beards. Sharp edges and an even trim.",
    4.7,
    64,
    [3],
    "13:30",
    withoutDesign,
  ),
];

const client = (
  n: number,
  name: string,
  extra: Partial<Client> = {},
): Client => ({
  id: `cl-${String(n).padStart(2, "0")}`,
  name,
  phone: `0917555${String(100 + n).padStart(4, "0")}`,
  isBlocked: false,
  visits: 0,
  ...extra,
});

export const BLOCKED_CLIENT_ID = "cl-11";

export const clients: Client[] = [
  client(1, "Carlo Dela Cruz"),
  client(2, "Anne Mendoza", { email: "anne.mendoza@example.com" }),
  client(3, "Jomar Perez"),
  client(4, "Rey Santos"),
  client(5, "Kevin Bautista"),
  client(6, "Jerome Aquino", { note: "Prefers scissors on top" }),
  client(7, "Allan Torres"),
  client(8, "Noel Garcia"),
  client(9, "Ian Ramos"),
  client(10, "Joshua Lim"),
  client(11, "Dennis Villanueva", {
    isBlocked: true,
    note: "Missed three bookings without a call.",
  }),
  client(12, "Paul Navarro"),
  client(13, "Ryan Castillo"),
  client(14, "Miguel Flores"),
  client(15, "Gilbert Soriano"),
  client(16, "Vince Domingo"),
  client(17, "Leo Fernandez"),
  client(18, "Nathan Cruz"),
  client(19, "Bryan Ocampo"),
  client(20, "Lito Magallanes"),
];

export const walkIns: Omit<QueueEntry, "estimatedWaitMin">[] = [
  {
    id: "q-1",
    name: "Randy P.",
    serviceId: "regular-haircut",
    barberId: "any",
  },
  { id: "q-2", name: "Elmer T.", serviceId: "fade", barberId: "jun" },
  { id: "q-3", name: "Boyet S.", serviceId: "haircut-beard", barberId: "any" },
];
