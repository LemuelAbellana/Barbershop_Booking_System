# Daily Grind: barbershop website and booking

The website, 4-step guest booking and owner dashboard for Daily Grind (Tugbok, Davao City). Black and white only, light and dark mode.

**The idea:** the shop runs itself. Bookings, reminders, the waitlist and the walk-in queue are handled automatically, and the owner's Today page only asks for the few things that need a person.

## Run it

You need Node.js 24 and Docker.

```bash
npm install
npm run setup        # once: private settings file, local database, tables, demo data
npm run dev          # http://localhost:3000
```

`npm run setup` creates `.env.local` with a random admin password (`ADMIN_PASSWORD`). Open that file to see or change it, then sign in at `/login`.

Later on, `docker compose up -d` starts the database again after a restart of the computer.

```bash
npm run check        # types, lint, formatting, tests, production build (the database must be running)
npm run knip         # unused files, exports and packages
```

## What happens by itself

| When                                | What the system does                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Someone books                       | Texts them a private link to change or cancel                                                                              |
| The day before, from 10 AM          | Texts a reminder                                                                                                           |
| A booking is cancelled or moved     | Texts everyone on that day's waitlist a link. The first to book gets the time                                              |
| A barber is out, or the shop closes | Moves each booking to another free barber at the same time and tells the client. If nobody is free, asks them to pick anew |
| A client's third no-show            | Blocks that number from online booking. Undoing the no-show undoes the block                                               |
| An arrived client's time ends       | Marks the booking done. A late client's time counts from when they arrived                                                 |
| The owner serves a walk-in          | Finds a free barber and blocks that chair, so nobody books over it                                                         |
| A walk-in becomes next in line      | Texts them, if they left a number                                                                                          |

These run every minute inside the app. The rules are in `lib/server/automations.ts`, the wording in `lib/server/messages.ts`.

## Going live

1. **Database:** any hosted Postgres that allows the `btree_gist` extension (Neon and Supabase do). Put its address in `DATABASE_URL`, then run `npm run db:migrate` and `npm run db:seed` (without `--demo`).
2. **Settings on the host:** `DATABASE_URL`, `SITE_URL` (the real address, used in texts), `ADMIN_PASSWORD` (long), `SESSION_SECRET` (new, random).
3. **Texts:** an account at [semaphore.co](https://semaphore.co) and `SEMAPHORE_API_KEY` (plus `SEMAPHORE_SENDER_NAME` once approved). Without a key, texts are recorded on the Texts page but not sent. Ask Semaphore to approve texts that contain your website link before launch.
4. **Timer:** on a normal server (`npm run start`) nothing to do. On a host that sleeps between visits (Vercel), have a scheduler call `GET /api/cron` every minute with the header `Authorization: Bearer <CRON_SECRET>`.
5. The build reads services, barbers and hours from the database and puts the website address in link previews, so `DATABASE_URL` and `SITE_URL` must be set while building too.
6. The limits per visitor use the address in `x-forwarded-for`, so run the app behind a host or proxy that sets it.

## Pages

| Address                                                                       | What it is                                                                                          |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `/`                                                                           | Home: hero, services, barbers, gallery, reviews, visit                                              |
| `/services`, `/barbers`, `/barbers/[slug]`, `/gallery`, `/visit`, `/policies` | Public pages                                                                                        |
| `/queue`                                                                      | Walk-in queue (behind `features.walkInQueue`)                                                       |
| `/book`                                                                       | Booking: service, barber, date and time, details                                                    |
| `/book/confirmed`, `/booking/[id]`                                            | Confirmation, and manage (reschedule or cancel)                                                     |
| `/login`                                                                      | Owner login                                                                                         |
| `/admin`                                                                      | Owner dashboard: Today, Appointments, Hours & time off, Services, Barbers, Clients, Texts, Settings |

## Where things live

- **Shop facts** (name, address, phone, socials, no-show limit, feature flags): `config/shop.ts`. Opening hours and the cancellation window start from this file, then the owner changes them in the dashboard.
- **Services, barbers, reviews:** in the database. The first values come from `lib/server/db/catalog.ts` and `reviews.ts`. The reviews are samples: replace them with real ones before launch.
- **Screens:** `app/` and `components/`. They read everything through `data` in `lib/data/`.
- **Backend:** `lib/server/`, one file per area. `app/api/data/[method]` is the only door from the browser, and `lib/data/methods.ts` lists what needs the owner's login.
- **Database:** tables in `lib/server/db/schema.ts`, changes to them in `drizzle/`. Postgres itself refuses two overlapping bookings for one barber.
- **Logo and photos:** `public/brand/`. Every photo is still a grey `PhotoPlaceholder`.
- **Colours and fonts:** `app/globals.css`.

## Test data

`npm run setup` adds made-up clients and bookings. The phone `0917 555 0111` is blocked, and next Saturday is fully booked. To start over: `docker compose down -v`, then `npm run setup`.
