# Win barbershops with branded, honest booking

The way to beat Booksy, Squire, Fresha, Vagaro, theCut, Square, Setmore and GlossGenius is not more features. It is removing the friction and distrust their users complain about, inside a site that looks like the shop and not like a marketplace. Every competitor runs the same basic flow (service → barber → time → details → confirm). They lose clients and owners in the same places: forced app downloads or accounts, surprise fees and deposits, cancellation charges that fire unreliably, reminders mixed with marketing, and back-ends owners call "far from intuitive." The design should therefore be a **four-step, guest-only booking flow** that shows price, deposit and cancellation policy before any personal details are asked for. It should sit on a **monochrome, typography-led, photo-first marketing site** that can be re-themed per client through tokens and a single config file. Behind it goes a **deliberately small owner dashboard**: a "Today" view, hours, services, barbers, clients and policies, all at full parity on phone and desktop. The recommended build is Next.js 16.5 (App Router), React 19.3, Tailwind 4.3, shadcn/ui (Base UI), react-hook-form + zod, date-fns and a mock data layer behind a typed interface, so a backend can be added later without touching the UI. Much of the competitive evidence comes from review sites and from vendor pages written about rivals, so treat individual numbers as directional. The pattern is consistent, though: trust and simplicity are the open ground.

## Competitors lose on fees, forced accounts and broken trust, not on features

The baseline features are already common to all of them. Online booking around the clock, SMS and email reminders, self-reschedule, deposits or a card on file, a waitlist, staff selection and links from Instagram and Google all exist across the field. That leaves little room to win on any one of them. The differences show up in the friction around the flow. GlossGenius markets that "clients book without downloading an app or logging in" ([GlossGenius](https://glossgenius.com/online-booking)). Booksy reviewers complain that "clients must download the app to book" and that a tip prompt *before* checkout confuses people who tip in cash and causes accidental overcharges ([Software Advice](https://www.softwareadvice.com/barbershop/booksy-profile/reviews/)). A Fresha reviewer dislikes that "clients have to make an account" ([Capterra Fresha](https://www.capterra.com/p/142138/Fresha/reviews/)). Squire's client app is well rated (**4.9 from about 16K ratings**), yet clients pay booking and waitlist fees that reviewers call "double dipping" ([Capterra Squire](https://www.capterra.com/p/153899/Squire-Barber-Appointment-App/reviews/); [App Store](https://apps.apple.com/us/app/squire/id957644357)).

Fees and billing are where owners get angriest. Booksy's Boost takes **30% ($10 minimum, $100 maximum)** of a new client's booking ([Software Advice](https://www.softwareadvice.com/barbershop/booksy-profile/reviews/)). Fresha charges a **20% new-client fee with a $6 minimum**. One professional reports being charged it for a client who never showed up ([Hackceleration](https://hackceleration.com/labs/use-case/barbershop-software)). Fresha's own help center confirms the fee rolls to the next attended visit after a no-show and is non-refundable ([Fresha Help Center](https://www.fresha.com/help-center/knowledge-base/billing-and-fees/101357-marketplace-new-client-fees)). Booksy's Trustpilot score is **2.9/5 across 16,587 reviews**. The complaints there cover disputed Boost charges, hour-long support holds, blocked clients still able to book, and spam texts ([Trustpilot](https://www.trustpilot.com/review/booksy.com?page=1)). Booksy even shipped an update titled "fixed cancellation fees now more reliable" ([Booksy](https://biz.booksy.com/whats-new/fixed-cancellation-fees-now-more-reliable)). Squire users report reminders mixed with promotional notifications they can't turn off ([App Store](https://apps.apple.com/us/app/squire/id957644357)). Setmore's lowest-rated area is cancellations, which reviewers call "confusing for staff and clients" (**72% negative** of the 29 mentions) ([Capterra Setmore](https://www.capterra.com/p/122035/SetMore/)).

| Platform | Strength to match | Weakness to exploit |
|---|---|---|
| Booksy | Marketplace reach, free reminders | App required, Boost 30% fee, tip-before-checkout, unreliable cancellation fees, support |
| Squire | Barber-specific, per-barber analytics, payroll | Client fees, month-long setup, mobile/desktop feature gaps, unremovable promo notifications |
| Fresha | Low price, "beautiful interface" | Client account required, 20% new-client fee even on no-shows, no phone support |
| Vagaro | Support, easy client site | "Way too complicated" setup, add-on costs pile up |
| theCut | Barber-only, free tier, no-show protection | $1.95 client mobile-pay fee, no payroll or booth rent |
| GlossGenius | No-app, no-login branded booking, flat price | Tiers gate features such as waitlist |
| Square | Free plan with reminders | No-show fees locked to $49/mo Plus |
| Setmore | Easy setup, free branded page | Sync glitches, confusing cancellations, no custom domain |

Sources: [Hackceleration](https://hackceleration.com/labs/use-case/barbershop-software), [Capterra Vagaro](https://capterra.com/p/153752/Vagaro/reviews/), [theCut](https://thecut.co/competitors/thecut-vs-booksy), and the review pages cited above.

The product position follows directly from this list:

- **The shop's own branded domain.** No competitor listings next to the shop. Squire argues marketplaces put boosted rival shops beside yours ([Squire](https://getsquire.com/business-edge/4-unexpected-ways-marketplace-apps-limit-growth)); that is a rival vendor's claim, but the risk is real.
- **No client app or account.**
- **Every fee shown before commit.**
- **Plain-language cancellation terms** at booking, on the confirmation and on the manage page.
- **Reminders kept separate from marketing**, with a one-tap marketing opt-out.

One barbershop-specific differentiator most general salon tools lack is a **live walk-in queue** ("3 ahead, about 25 min"), which Barberly offers ([Hackceleration](https://hackceleration.com/labs/use-case/barbershop-software)). It is worth designing as an optional module.

## A four-step guest flow with prices up front removes the main reasons people abandon

Baymard's surveys put **unexpected extra costs (40%)** as the top reason people abandon a checkout, followed by **forced account creation (18%)** and a **process that is too complicated (17%)** ([Baymard](https://baymard.com/learn/reduce-cart-abandonment)). The average checkout has **5.1 steps and 11.3 fields**, while about 8 fields would be enough ([Baymard](https://baymard.com/blog/checkout-flow-average-form-fields)). The Canadian Digital Service's review of booking patterns adds three rules. Show real availability early. Ask for personal information only after a time is chosen. Never require sign-in before showing availability ([CDS](https://cds-snc.github.io/project-docs/booking/design-patterns)). CDS presents these as hypotheses, not validated research, but they line up with the abandonment data.

The recommended flow is **Service → Barber → Date/Time → Details & Confirm**:

- **Service comes first** because it sets both the duration (which decides which slots exist) and the price (which must be visible early).
- **Barber comes second.** "Any available barber" is the first, preselected card because it offers the most slots. The barber step is skipped when the shop has only one barber, or when the client arrives from a "Book with Marcus" link. That deep link also answers a known failure, where widgets default to "any barber" and hide a regular client's barber ([The Stacc](https://thestacc.com/blog/barbershop-website-cro/)).
- **Uncertainty:** no published A/B test compares service-first, barber-first and time-first orders. Some respected shops (Avenue Barbershop) lead with barber selection ([Nanoglobals](https://nanoglobals.com/barbershop-websites/)). Service-first with a barber deep link covers both kinds of client.

**Progress and navigation.** Follow NN/g and Baymard. Show "Step X of Y" with short labels ([NN/g](https://www.nngroup.com/articles/wizards/)). Make completed steps clickable, and don't show state by colour alone ([Baymard](https://baymard.com/blog/progress-indicator-ui-ux)). Put the step count in both the page `<title>` and the `h1`, and keep data that has been entered when someone jumps back to an earlier step ([W3C WAI](https://w3.org/WAI/tutorials/forms/multi-page/)). WCAG 2.2's Redundant Entry criterion forbids asking for the same information twice ([W3C](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)).

**Booking state.** Keep the selection in URL search params so browser Back, refresh and shared links all work. If the client changes the service after picking a time, keep the barber and re-check the slot with an inline message instead of silently clearing it.

**The time step is where clients struggle most.** Baymard's benchmark found participants misjudged which dates and times were available and missed options they could have used. The best design used "a clear visual hierarchy" from date to slot ([Baymard](https://baymard.com/mcommerce-usability/benchmark/mobile-page-types/time-booking-interface)).

- **Mobile layout:** a 14-day date strip with availability markers, defaulting to the first day that has a free slot, not to today. Below it, a slot grid grouped into Morning, Afternoon and Evening, with chips at least 44px tall.
- **Next available shortcut:** a line at the top such as "Next available: Thu 2:30 PM with any barber."
- **Unavailable times:** hide them rather than showing a field of greyed-out chips.
- **When a day is full,** offer these in order: the same time with any barber, then the next available date, then a waitlist or a call/WhatsApp link. Never leave an empty grid with no next step.
- **Date strip interaction:** it needs arrow buttons as well as swipe, because WCAG 2.2 SC 2.5.7 requires a single-pointer alternative to dragging ([W3C](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)).
- **Desktop:** a month grid can sit beside the slot list. It should follow the APG keyboard model: arrow keys, PageUp/PageDown and roving tabindex ([W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)).
- **Time zone:** show times in the shop's local time, labelled once.

**The details step asks for three or four fields:**

- **Full name**, in one field. **42%** of Baymard participants typed their full name into a "First name" box ([Baymard](https://baymard.com/blog/checkout-flow-average-form-fields)).
- **Mobile number**, using `type="tel"`.
- **Email** and **notes**, both optional.
- If the shop takes a deposit, it is flagged on the service card and in the running summary *before* this step. Showing it for the first time at confirm is exactly the 40% "extra costs" trigger.
- A one-line policy sits beside the confirm button, for example "Free cancellation up to 4 hours before."

**The confirmation screen** shows the full summary in shop time, with these actions:

- Add to calendar (a Google link and an .ics file).
- Get directions.
- A tokenised "Manage booking" link to reschedule or cancel.
- Only then, an optional "save my details" prompt. Baymard recommends offering account creation at confirmation, and **84%** of sites don't ([Baymard](https://baymard.com/blog/checkout-flow-average-form-fields)).

**Reminders matter.** A meta-analysis of 21 studies found SMS reminders cut no-shows from **21% to 15%**, and multiple reminders worked better than one ([BMJ Open](https://bmjopen.bmj.com/content/6/10/e012116.full)). That evidence comes from healthcare, so treat it as an approximation for barbershops. The confirmation screen should still say "You'll get a text reminder."

**On mobile,** a sticky bottom bar carries the running summary ("Skin Fade · Any barber · ₱350") and a descriptive next action ("Choose time →"). This follows grip data showing **49%** of users hold the phone one-handed ([Addy Osmani](https://addyosmani.com/blog/touch-friendly-design/)). The bar needs scroll padding and safe-area insets so it never covers a focused field, which would violate WCAG 2.2's Focus Not Obscured criterion ([W3C](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)).

## Award-level shop sites are monochrome, type-led and photographed in the shop

The barbershop sites Awwwards recognises share a visual language. **Hagi's** (Site of the Day; Design 7.9, Animations 8.00 and WPO 7.80, so rich motion with good performance) is black and typography-driven ([Awwwards](https://www.awwwards.com/sites/hagisbarbershop)). **CRISP** (Honorable Mention, August 2026) pairs #000000 with a warm off-white #F3EFED ([Awwwards](https://www.awwwards.com/sites/crisp-barbershop)). **Porem** in Amsterdam leans on big imagery and a "Meet our Barbers" gallery ([Awwwards](https://www.awwwards.com/sites/porem-barbershop)). The roundup favourites add a short list of conversion habits ([Nanoglobals](https://nanoglobals.com/barbershop-websites/); [CyberOptik](https://www.cyberoptik.net/blog/best-barber-shop-websites/)):

- Booking stays on-site in a modal or embed. Facebook redirects scored lowest.
- Every service shows price and duration.
- Every barber has a profile with some personality.
- Real photos of the shop, not stock.
- Google reviews embedded on the homepage.
- A footer with hours, map and phone.
- A specific concept or hook, such as Scissors & Scotch naming its services after scotch-aging tiers, or Avenue's "Since 1933."

DesignRush's 2026 trends report makes the same point from another angle. Typography now carries personality because AI-generated imagery looks generic, and stock hero photos read as template-like ([DesignRush](https://www.designrush.com/trends/web-design-trends)).

For a product resold to many shops, that suggests **three preset themes**:

| Preset | Base | Text | Accent |
|---|---|---|---|
| Noir | near-black | warm off-white | brass |
| Parlour | cream | ink | oxblood |
| Tile | white | black | one muted green or teal |

Each preset pairs a characterful display face (a high-contrast serif, a condensed grotesk or a slab) with a neutral sans for prices and forms, using tabular numerals. All the fonts should come from Google Fonts or Fontshare so they can be resold without licence trouble. Individual licences were not verified here.

These presets are design judgment, not tested conversion data, and their hex values must be contrast-checked. WCAG requires **4.5:1** for body text and **3:1** for large text and UI component boundaries ([W3C](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum); [W3C 1.4.11](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast)). The classic failure is white text on a mid-gold button; use dark text on gold instead. The barber pole, razor and moustache should appear at most once, as a mark, and pole red/white/blue should never be used as UI colours. **95.9%** of homepages had detectable WCAG failures in WebAIM's 2026 scan, as cited by DesignRush ([DesignRush](https://www.designrush.com/trends/web-design-trends)), so getting accessibility right is itself a way to stand out.

**Motion should stay restrained:** 300–600ms entrances and 50–100ms staggers, within Core Web Vitals budgets (LCP under 2.5s, INP under 200ms, CLS under 0.1) ([DesignRush](https://www.designrush.com/trends/web-design-trends)).

**An optional hero video** is a theme flag. It should be a short, muted `playsinline` loop in WebM and MP4 with no audio track. It always needs a poster image, because a `<video>` without one can become the LCP element ([web.dev](https://web.dev/learn/performance/video-performance)). It falls back to a still image when the visitor prefers reduced motion. A faint CSS grain overlay adds an editorial feel for a few kilobytes. Avoid auto-rotating sliders.

**The sitemap stays small:**

- Home, with anchored sections in this order: hero with Book now; services; barbers; gallery; reviews; visit.
- `/services`
- `/barbers` and `/barbers/[slug]`
- `/gallery`
- `/visit`
- `/book`
- `/policies`

**The common mistakes have direct fixes** ([The Stacc](https://thestacc.com/blog/barbershop-website-cro/)):

- **Hours that disagree between page, widget and Google profile.** Hours come from one config source and drive an "Open now · closes 7pm" badge everywhere.
- **Sticky bars covering the call button.** A Book button sits in the header, and a non-overlapping Book + Call bar sits at the bottom on mobile.
- **Errors shown only by colour.** Errors are written out in text.
- **No prices, or prices only in a PDF.** Services are listed in HTML with prices.

**White-label architecture** follows Brad Frost's layering: core tokens, then a brand theme, then a client override ([Brad Frost](https://bradfrost.com/blog/post/the-many-faces-of-themeable-design-systems/)). In practice:

- A handful of semantic CSS variables (`--background`, `--primary`, `--accent`, `--radius`, `--font-display`).
- A `data-theme` preset.
- One `config/shop.ts` per client holding name, logo, hours, currency, locale, services, barbers, gallery, reviews, policies and feature flags (hero video, walk-in queue, multi-location).

Components never hard-code colours or copy. That rule is what makes the product resellable.

## Owners need a "Today" screen and plain controls, not a control panel

Owner complaints show that complexity is the competitors' weak spot. Vagaro "can feel complex when using several features" and its setup is "way too complicated" ([Capterra Vagaro](https://capterra.com/p/153752/Vagaro/reviews/)). Booksy's backend is "far from intuitive," changing daily calendar status "can be tricky," and owners ask for every-other-week recurring hours and per-barber figures instead of combined totals ([Software Advice](https://www.softwareadvice.com/barbershop/booksy-profile/reviews/)). Squire's setup "took almost a month," and some features work only on mobile or only on desktop ([Capterra Squire](https://www.capterra.com/p/153899/Squire-Barber-Appointment-App/reviews/)). Fresha's reporting is "average with some critical misses" ([Capterra Fresha](https://www.capterra.com/p/142138/Fresha/reviews/)). Booksy owners report blocked clients still getting through ([Trustpilot](https://www.trustpilot.com/review/booksy.com?page=1)).

**The design-phase dashboard is six screens, all at full parity on phone and desktop:**

1. **Today:** a per-barber timeline, the next client, the walk-in queue and quick status changes (arrived, no-show, done).
2. **Appointments:** a day or week list with filters.
3. **Hours and time off:** a weekly editor with recurring patterns and one-off blocks.
4. **Services:** name, price, duration, category and deposit flag.
5. **Barbers:** profile, photo, specialties and which services they offer.
6. **Clients and settings:** client notes with a working block toggle; cancellation window, deposit rules and brand preview.

Per-barber stats (bookings, revenue, no-shows, utilisation) belong as cards on the Today screen, not as a separate reports suite.

**Leave out of the first version:** payroll, booth-rent collection, POS, marketing campaigns and AI receptionists. Competitors sell these as premium tiers (Squire Executive at $150/mo; AI add-ons at $29.95–$99/mo) ([Hackceleration](https://hackceleration.com/labs/use-case/barbershop-software)). They are not needed to prove the design. The owner-facing pitch the UI can make is **one flat plan, no per-barber charge and no marketplace commission.** The research found no hands-on screenshots of competitor dashboards and no data on which features owners actually use, so this scope comes from the complaints, not from usage data.

## Next.js 16.5 with shadcn and a swappable mock layer keeps the build small

**The versions below were checked against the npm registry on 19 December 2026.**

**Core:**

- **Next.js 16.5.3** with the App Router. 16.5 shipped on 2 December 2026, and a security release followed on 15 December ([Next.js 16.5](https://nextjs.org/blog/next-16-5.md); [npm](https://registry.npmjs.org/next/latest)).
- Next.js 17 will drop webpack in early 2027, and **16 LTS runs through late 2028**, which makes 16.x a safe base ([Next.js blog](https://nextjs.org/blog)).
- **React 19.3.1** and **Tailwind 4.3.5** ([npm React](https://registry.npmjs.org/react/latest); [Tailwind v4.3](https://tailwindcss.com/blog/tailwindcss-v4-3)).
- **Node.js 20.9 or newer** is required ([Next.js docs](https://nextjs.org/docs/app/getting-started/installation.md)).

**Scaffold.** `npx create-next-app@latest barbershop --yes --no-agent-feedback` produces TypeScript, Tailwind, ESLint, the App Router, Turbopack, the `@/*` alias and an `AGENTS.md` ([create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)).

**One trap:** npm's `latest` TypeScript is now **7.1.2**, and installing TypeScript 7 directly as `typescript` breaks `eslint-config-next`. Pin TypeScript to 6.x or 5.x, or use the alias setup in the docs ([Next.js ESLint docs](https://nextjs.org/docs/app/api-reference/config/eslint)). It was not confirmed which TypeScript version the scaffold actually writes into package.json, so check it after scaffolding.

**UI layer:**

- **shadcn/ui CLI v4.** Base UI has been the default primitive library since July 2026; Radix is still supported ([shadcn](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)).
- **react-hook-form 7.94 + zod 4.6 + @hookform/resolvers** with shadcn's `<Field>` pattern ([shadcn forms](https://ui.shadcn.com/docs/forms/react-hook-form)). The shadcn examples use zod 3 syntax, so check that `zodResolver` accepts zod 4 schemas before relying on it.
- **date-fns 4.4.** The shadcn Calendar is built on react-day-picker, which already uses date-fns, so this avoids shipping two date libraries.
- **lucide-react** for icons and **next-themes** for dark mode ([shadcn dark mode](https://ui.shadcn.com/docs/dark-mode/next)).
- No state library and no heavy calendar package. The admin day view is a hand-built CSS grid.

**Data layer.** Domain types and zod schemas live in `lib/types.ts`. A `DataSource` interface sits in `lib/data/source.ts`, with a mock implementation in `lib/data/mock/` that adds about 300ms of simulated latency so loading states show. A pure `lib/booking/slots.ts` generates slots from opening hours, service duration and existing bookings. UI code imports only `lib/data`, never the mock directly, so a real backend later replaces one file. This is standard engineering practice, not an official Next.js pattern.

**Routes** split into a `(marketing)` group, `book/` and `book/confirmed`, a mocked `booking/[id]` manage page, and `admin/`.

**Quality gates:**

- Keep the generated ESLint config and add `eslint-plugin-jsx-a11y`.
- **Playwright 1.66** with iPhone, Pixel, iPad and desktop projects, plus **@axe-core/playwright** scans on every page ([npm](https://registry.npmjs.org/)).
- Next 16.2+ forwards browser errors to the terminal, which helps AI agents debug ([Next.js 16.2 AI](https://nextjs.org/blog/next-16-2-ai.md)).

**Agent setup:**

- Add project rules outside the managed block in `AGENTS.md`, and a `CLAUDE.md` that contains `@AGENTS.md`. Claude Code reads AGENTS.md on its own only when no CLAUDE.md exists ([Claude Code memory](https://code.claude.com/docs/en/memory)).
- Keep each instruction file under about 200 lines.
- Define three subagents in `.claude/agents/`: `ui-builder`, `design-reviewer` (read-only tools) and `test-runner` ([Claude Code subagents](https://code.claude.com/docs/en/sub-agents.md)).
- Split the work by route group (marketing, booking, admin) so parallel agents don't edit the same files.
- **Unverified:** whether Orca reads `.claude/agents/` or needs its own format. No information on Orca was found.

## Conclusion

The competitive gap is about honesty, not technology. Every rival can already take a booking. The complaints are about who the site serves: the platform's marketplace and fee model, or the shop and its client. A design that shows the shop's own brand, never surprises the client with a cost, states its cancellation rule in one sentence, and lets the owner run the day from a single screen speaks directly to the reviews that hurt Booksy, Fresha, Squire and Vagaro. The fact that most premium shop sites are near-monochrome helps the resale model: a strong type system plus three presets can make dozens of shops look distinct at almost no cost per client.

The main risks are evidence gaps, not design choices. There is no barbershop-specific data on step order, the "any barber" default, deposit disclosure or galleries, so the first live clients should be instrumented to settle those questions instead of assuming the answers. The most valuable additions after the design phase are the ones that turn trust into lower costs for the owner: reliable no-show protection, a walk-in queue, and reminders that are never used for marketing. Those, not payroll or AI receptionists, are what make the product worth switching to.
