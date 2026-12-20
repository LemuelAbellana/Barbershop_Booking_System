# Daily Grind Barbershop: Booking Website Design Plan (Frontend Only)

> Phase 1 is the design and frontend. There is no backend. All data comes from typed mock data behind one interface, so a real backend can be added later without touching the UI.
> Companion file: `ORCA_NEXTJS_SETUP.md` (stack, how your `.claude` blueprint is applied, agent owners and build order).
> Agent owners from the blueprint (`NEXTJS-SETUP.md`): **designer** owns look and layout, **creative-developer** owns motion, **manager → worker** owns the mock data layer, and **e2e-tester**, **performance-engineer** and **security-engineer** run the checks.
> Evidence behind every decision: `research/Barbershop booking website design.md`.

---

## 1. Product in one paragraph

The website and booking system for **Daily Grind**, a barbershop, under its own name and domain. The look comes straight from its logo: **black and white only, with light and dark mode**. Clients book in four steps without downloading an app or making an account, and they see the price, deposit and cancellation rule before giving any personal details. The owner runs the day from one "Today" screen. All shop content (name, hours, services, barbers) lives in one config file and the mock data, so nothing is hard-coded and the build can be reused for another shop later.

## 2. Why this beats the competitors

Booksy, Squire, Fresha, Vagaro, theCut, Square, Setmore and GlossGenius all use the same flow: service, barber, time, details, confirm. People don't complain about missing features. They complain about friction and trust:

| What users hate | Who does it | What we do instead |
|---|---|---|
| Must download an app or create an account | Booksy (app), Fresha (account) | Guest booking. An optional "save my details" offer only after confirming |
| Surprise fees and deposits | Squire client fees, Fresha 20% new-client fee, Booksy 30% Boost | Price, duration and deposit on every service card and in the running summary |
| Tip prompt before checkout | Booksy | No tip prompt in the booking flow |
| Confusing or unreliable cancellations | Setmore, Booksy | A one-sentence policy beside Confirm, on the confirmation and on the manage page |
| Reminders mixed with promotions | Squire | Reminders are never marketing. Marketing opt-out is separate |
| Competitor shops listed next to yours | Marketplaces | The shop's own branded site. No marketplace |
| Owner back-end "far from intuitive" | Vagaro, Booksy | Six plain screens, the same on phone and desktop |
| Blocked clients can still book | Booksy | The block toggle is shown as enforced in the booking flow (mocked) |

**Unique, barbershop-specific extra (optional module):** a live walk-in queue ("3 ahead · about 25 min").

**Owner pitch shown on the product's sales page later:** one flat plan, no per-barber charge, no commission.

## 3. Design principles (rules every screen follows)

1. **Booking is never more than one tap away.** There is a Book button in the header, and on mobile a bottom bar with **Book** and **Call** that never covers content.
2. **Nothing is a surprise.** Any cost is shown before the details step.
3. **Always a next step.** No empty states without an action.
4. **Show state with text and icons, not colour alone.**
5. **Mobile first.** Design at 375px, then scale up to 768px and 1280px.
6. **No hard-coded colours, fonts or copy in components.** Everything comes from tokens and `config/shop.ts`.
7. **Restrained motion:** 300 to 600ms entrances, honour `prefers-reduced-motion`, no auto-rotating sliders.
8. **WCAG 2.2 AA:** 4.5:1 text contrast, 3:1 for borders and focus rings, tap targets of 44px or more.

## 4. Sitemap

```
/                      Home (single scroll with anchors)
/services              Full menu with price + duration
/barbers               All barbers
/barbers/[slug]        Barber profile + "Book with {name}"
/gallery               Real shop/cut photos (grid + lightbox)
/visit                 Map, address, hours, parking, contact
/policies              Cancellation, deposit, late arrival (plain language)
/book                  4-step booking flow
/book/confirmed        Confirmation
/booking/[id]          Manage booking: reschedule / cancel (mock)
/queue                 Walk-in queue status (optional, feature flag)
/admin                 Owner dashboard (6 screens, see §8)
```

### Home page sections, in order

1. **Hero:** shop name, a short hook line, a **Book now** button and an "Open now · closes 7 PM" badge. A real photo, or an optional muted video loop with a poster image.
2. **Services preview:** 4 to 6 most popular services with price and duration, plus a "See full menu" link.
3. **Barbers:** photo, name, specialty and a "Book with {name}" button.
4. **Gallery strip:** 6 to 8 photos linking to /gallery.
5. **Reviews:** 3 Google-style review cards, average rating and count.
6. **Visit:** map embed placeholder, address, hours table, phone and directions.
7. **Footer:** hours, address, phone, socials, policies link.

## 5. Booking flow (the core of the product)

Four steps: **Service → Barber → Date & Time → Details & Confirm**.

**Shared rules for all steps**
- A "Step 2 of 4 · Choose barber" label in both the page `<title>` and the `h1`. Move focus to the `h1` when the step changes.
- The progress indicator has short labels. Finished steps are clickable and keep their choices.
- Booking state lives in URL search params (`?service=skin-fade&barber=any&date=2027-01-08&time=14:30`), so Back, refresh and shared links all work.
- **Sticky bottom bar on mobile** (a side summary card on desktop) shows something like "Regular Haircut · Any barber · ₱100 · 30 min" and a descriptive button such as "Choose time →". It uses safe-area insets and scroll padding so it never hides a focused field.
- Selectors are real radio groups styled as cards.

**Step 1: Service**
- Cards grouped by category (Haircuts, Beard, Combos, Kids). Each card shows name, short description, **price, duration**, and a deposit badge where one applies (Daily Grind takes no deposit, so it's hidden; the feature stays for later).
- One service per booking in version 1. An "Add beard trim" upsell chip is allowed if it simply switches to the combo service.

**Step 2: Barber**
- The first card is **"Any available barber · most times"**, preselected.
- Then each barber: photo, name, specialty, rating, and "Next free: Today 3:00 PM".
- This step is skipped when the shop has one barber or the client arrived from "Book with {name}".

**Step 3: Date & Time**
- At the top: "Next available: Thu 2:30 PM with any barber", which books that slot in one tap.
- **Mobile:** a 14-day horizontal date strip with arrow buttons (swiping alone isn't enough) and a dot on days with free slots. It opens on the first day that has availability.
- **Desktop:** a month calendar on the left and the slot list on the right, with arrow-key navigation.
- Slots are grouped **Morning / Afternoon / Evening** as chips at least 44px tall. Unavailable times are **hidden**, not greyed out.
- **Full day:** offer, in order, (1) the same time with any barber, (2) the next available date, (3) joining the waitlist or calling.
- Times are in shop local time, labelled once ("All times Manila time").

**Step 4: Details & Confirm**
- Fields: **Full name** (one field), **Mobile number** (`type="tel"`), **Email (optional)**, **Notes for your barber (optional)**.
- Inline validation with the error written as text under the field.
- The summary card repeats service, barber, date, time, price and deposit.
- One policy line above the button: "Free cancellation up to 4 hours before."
- The button reads **"Confirm booking"** and shows a spinner and is disabled while submitting.

**Confirmation (/book/confirmed)**
- A large check mark, then "You're booked, {first name}", with the summary in shop time.
- Actions: **Add to calendar** (Google link + .ics), **Get directions**, **Manage booking** (link to /booking/[id]).
- "You'll get a text reminder the day before."
- Only then, an optional "Save my details for next time".

**Manage booking (/booking/[id])**
- Summary, **Reschedule** (reuses step 3), **Cancel** (a dialog that restates the policy), and the shop's contact details.

## 6. Visual design system

### 6.1 Brand: Daily Grind, black and white only

The brand comes from the Daily Grind logo: heavy, italic, uppercase letters cut by thin diagonal slashes, in white on black (or black on white on the sticker version). The site uses **no colour at all**: only black, white and a few greys in between.

**Light and dark mode** (next-themes, `class` strategy):

| Token | Dark mode (default, matches the logo) | Light mode |
|---|---|---|
| background | `#000000` | `#FFFFFF` |
| foreground (text) | `#FFFFFF` | `#000000` |
| card / raised surface | `#0F0F0F` | `#F5F5F5` |
| muted text | `#A3A3A3` | `#525252` |
| border | `#2E2E2E` | `#D4D4D4` |
| primary button | white background, black text | black background, white text |
| focus ring | `#FFFFFF`, 2px + 2px offset | `#000000`, 2px + 2px offset |

- **Default:** follow the visitor's system setting, falling back to dark. A sun/moon toggle sits in the header (and in admin). The choice is remembered, and there's no flash of the wrong theme on load.
- **Logo:** use the client's real logo file, never a font imitation. `brand/daily-grind-logo.svg` uses `fill="currentColor"`, so it's white in dark mode and black in light mode automatically. Inline it as a React component (or use `mask-image`) so `currentColor` works. `daily-grind-sticker.svg` is for the favicon, social image and 404 page. These SVGs were traced from PNGs; if Daily Grind has an original vector file, swap it in.
- **Type:** headings in **Montserrat Black Italic (900), uppercase**, with tight letter-spacing. It's free on Google Fonts and close to the logo's heavy slanted style. Body text, prices and forms use **Inter** with tabular numerals. Both load through `next/font`.
- **Signature detail, taken from the logo:** a thin diagonal slash. It's used for section dividers, the active step in the booking progress bar, the selected slot's corner, and a diagonal wipe reveal on the hero. One motif, used consistently, makes the site feel unique with no colour.
- **Without colour, states need other signals:** selected = filled (inverted) + check icon; disabled = dashed border + text; error = ⚠ icon + bold text message + thick border; success = ✓ icon + text. Nothing relies on colour, which also meets WCAG.
- Pure black and white give 21:1 contrast. Check the greys: muted text must stay at 4.5:1 or more on both backgrounds, and borders at 3:1 or more for inputs.
- Photos: black-and-white or desaturated (a CSS `grayscale` filter on placeholders), so pictures never bring colour into the page.
- The barber pole, razor or moustache appears **nowhere**; the logo carries the brand.

### 6.2 Tokens (semantic CSS variables, two sets: `:root` = light, `.dark` = dark)

`--background --foreground --card --muted --muted-foreground --primary --primary-foreground --accent --border --ring --radius --font-display --font-sans`

Components use these tokens only, never `#000`/`#fff` or `black`/`white` directly, so light and dark mode always work.

### 6.3 Imagery and motion (GSAP, owned by creative-developer)

- Real shop and cut photos. Use placeholder photos from a free stock source during design, clearly marked "replace".
- A subtle CSS grain overlay on hero sections is optional.
- **One hero moment per page.** On Home, that's a SplitText reveal of the shop name and tagline (0.6 to 0.8s). Everything else stays calm.
- Section entrances: fade and lift with ScrollTrigger, 0.4 to 0.6s with 50 to 100ms stagger, played once.
- Gallery: a gentle scale on hover, and a lightbox open/close of about 0.25s.
- Booking: only a 0.2 to 0.3s slide/fade between steps, and a brief check-mark draw on confirmation. **Nothing may delay a tap or hide a slot.**
- Admin: no GSAP. CSS transitions only.
- Reduced motion shows the final state with a simple fade. Content stays readable with JavaScript off.
- Animate only `transform` and `opacity`.
- Performance targets: LCP under 2.5s, INP under 200ms, CLS under 0.1.

### 6.4 3D (off in v1)

There's no 3D in version 1. It would slow mid-range phones and doesn't help anyone book. It's kept as **Direction B** for later: a slowly turning black-and-white 3D clipper model in the hero, desktop only, behind a `hero3d` flag, with a poster-image fallback, following the blueprint's `three-d` skill.

### 6.5 Components to design

Header (with an "Open now" badge), mobile Book/Call bar, ServiceCard, BarberCard, ReviewCard, HoursTable, DateStrip, SlotGrid, BookingSummary (both the sticky bar and the side card), StepProgress, EmptyState with actions, Gallery lightbox, Footer.

## 7. Shop config (`config/shop.ts`)

One file per client holds the following:

```ts
{
  name: "Daily Grind", tagline, logo: "/brand/daily-grind-logo.svg",   // currentColor: black in light mode, white in dark
  defaultTheme: "system",            // "system" | "dark" | "light"
  locale: "en-PH", currency: "PHP", timezone: "Asia/Manila",
  contact: { phone, whatsapp?, email, address, mapUrl },
  hours: [{ day, open, close } | { day, closed: true }],
  policies: { cancellationHours: 4, depositPolicy, lateArrivalMinutes: 10 },
  socials: { instagram?, facebook?, tiktok? },
  features: { heroVideo: false, walkInQueue: false, gallery: true, reviews: true }
}
```

Services, barbers, reviews and gallery are mock data typed by `lib/types.ts`. Hours from this single source drive the "Open now" badge, /visit and slot generation, so they can never disagree.

## 8. Owner dashboard (`/admin`, mock only)

There are six screens, each fully usable on a phone. On mobile the sidebar becomes a Sheet.

1. **Today:** a timeline per barber (columns on desktop, tabs on mobile), the next client card, quick status buttons (Arrived · Done · No-show), the walk-in queue (if enabled), and stat cards per barber (bookings, revenue, no-shows).
2. **Appointments:** a day or week list, filters by barber and status, and a detail drawer.
3. **Hours & time off:** a weekly hours editor with recurring patterns ("every other week") and one-off blocks.
4. **Services:** a table with name, category, price, duration and deposit toggle. Add and edit happen in a dialog.
5. **Barbers:** profile, photo, specialties, which services they do, and their working hours.
6. **Clients & settings:** client list with notes and a **Block** toggle, plus policies (cancellation window, deposit rules), and a light/dark preview of the public site.

**Not in version 1:** payroll, booth rent, POS, marketing campaigns, AI receptionist, a separate reports suite.

## 9. Responsive and accessibility checklist

- Breakpoints: 375 (design base), 768, 1024 and 1280 or wider. Nothing scrolls sideways at 320px.
- Tap targets are 44px or more, and fields are 16px or larger so iOS doesn't zoom.
- Every interactive element works by keyboard, with a visible focus ring at 3:1 contrast.
- The date strip has arrow buttons. The calendar follows the W3C APG date picker keyboard pattern.
- Errors are written in text and linked to the field with `aria-describedby`.
- Page titles change on each booking step.
- Lighthouse Accessibility scores 100 on `/`, `/book` and `/admin`, and `impeccable detect` shows no open issues.

## 10. Definition of done for the design phase

- [ ] All routes in §4 render with mock data in **both light and dark mode**, with no colour anywhere except in photos the client provides later.
- [ ] A client can complete a booking on a 375px phone in under 60 seconds with no account.
- [ ] Every cost is visible before the details step.
- [ ] Switching the theme causes no flash, no unreadable text and no invisible borders or icons.
- [ ] Changing `config/shop.ts` or the mock data changes name, hours, services and barbers without code changes.
- [ ] All six admin screens work on a phone and on a desktop.
- [ ] Lint and build pass. The e2e-tester flows in `ORCA_NEXTJS_SETUP.md` §6 pass in Orca's browser at 390x844 and 1366x768.
- [ ] performance-engineer budgets are met, and motion respects reduced motion.

## 11. Open questions for Lems

1. Default currency and locale: I assumed **PHP / en-PH / Asia/Manila**. Change it in `config/shop.ts` if needed.
2. Deposits: none for Daily Grind (you pay at the shop). The feature stays behind a setting.
3. Walk-in queue: include it in the demo (assumed yes, behind a flag)?
4. Shop details (address Molave St, Tugbok, Davao City; ₱100 haircut; hours, barbers, services): see `SHOP_DUMMY_DATA.md` or NEXTJS-SETUP.md §3.5.
