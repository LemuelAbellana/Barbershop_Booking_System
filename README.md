# Daily Grind: barbershop website and booking

The website, 4-step guest booking and owner dashboard for Daily Grind (Tugbok, Davao City). Black and white only, light and dark mode.

**Phase 1 is frontend only.** There is no backend, database, login or payment. All data is mock data in the browser.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000 (add -- -p 3001 if 3000 is taken)
npm run check        # types, lint, formatting, unit tests, production build
npm run knip         # unused files, exports and packages
```

Needs Node.js 20.9 or newer.

## Pages

| Address                                                                       | What it is                                                                        |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `/`                                                                           | Home: hero, services, barbers, gallery, reviews, visit                            |
| `/services`, `/barbers`, `/barbers/[slug]`, `/gallery`, `/visit`, `/policies` | Public pages                                                                      |
| `/queue`                                                                      | Walk-in queue (behind `features.walkInQueue`)                                     |
| `/book`                                                                       | Booking: service, barber, date and time, details                                  |
| `/book/confirmed`, `/booking/[id]`                                            | Confirmation, and manage (reschedule or cancel)                                   |
| `/admin`                                                                      | Owner dashboard: Today, Appointments, Hours, Services, Barbers, Clients, Settings |

## Where Daily Grind's real content goes

- **Shop facts** (name, tagline, address, phone, hours, policies, socials, feature flags): `config/shop.ts`.
- **Services, barbers, reviews, demo bookings and clients:** `lib/data/mock/`.
- **Logo files:** `public/brand/`. The favicon is `app/icon.svg` and the social image is `app/opengraph-image.png`.
- **Photos:** every photo is a grey `PhotoPlaceholder` (`components/site/PhotoPlaceholder.tsx`). Swap in real black-and-white photos with `next/image`.
- **Colours and fonts:** `app/globals.css` (`:root` is light, `.dark` is dark). Components use these tokens only.

## Where the backend plugs in

`lib/data/index.ts` exports one object, `data`, that implements the `DataSource` interface in `lib/data/source.ts`. Replace that one line with a real implementation (API calls or server actions) and the pages keep working. Pages never import the mock directly; ESLint blocks it.

## Demo limits (mock data)

- Bookings, status changes, blocks and admin edits are saved in **this browser only** (localStorage key `daily-grind:mock:v1`). Clear site data to reset.
- Admin edits to prices, hours and the cancellation window affect the booking flow and admin in that browser. The public pages (`/services`, opening hours) still show `config/shop.ts` and the mock data, because they are rendered on the server. A real backend fixes this.
- Test data: the phone `0917 555 0111` is blocked, and next Saturday is fully booked.
- `/admin` has no login yet. Add auth before going live, plus security headers (CSP, `frame-ancestors`) in `next.config.ts`.

## Project notes

- Agent team setup: `.claude/` (see `NEXTJS-SETUP.md`). Build decisions: `.claude/team/DECISIONS.md`.
- Design rules: `BARBERSHOP_DESIGN_PLAN.md`. Run order: `ORCA_NEXTJS_SETUP.md`.
