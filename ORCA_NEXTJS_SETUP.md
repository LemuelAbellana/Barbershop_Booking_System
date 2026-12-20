# Barbershop Booking System: Next.js Setup and Agent Orchestration (Orca)

> This file is the run order. `NEXTJS-SETUP.md` (in this folder) is your `.claude` blueprint, adapted to this project and extended with code-quality checks: strict types, lint rules, formatting, unit tests and code review.
> What to build and the design rules: `BARBERSHOP_DESIGN_PLAN.md`. The evidence behind them: `research/Barbershop booking website design.md`.
> Phase 1 is **frontend and design only**: no backend, database or auth. All data is typed mock data behind `lib/data`.

Paths used below:
- **Project root:** `/run/media/lemzyy/Vol 2/Projects/Barbershop_Booking_System/`
- **Blueprint:** `NEXTJS-SETUP.md` in the project root (the improved, barbershop version)
- **Source folder** (the blueprint's "copy from source" files): `/run/media/lemzyy/Vol 2/Projects/RPICProject/.claude/`

---

## 0. Prompt to paste into Orca

```
You are the lead engineer (senior, 10+ years) for the Daily Grind barbershop booking website in this folder.
Brand: black and white ONLY (no colour anywhere), matching the Daily Grind logo, with light and dark mode.
Frontend and design only: NO backend, NO database, NO auth. All data is typed mock data behind lib/data.

Read fully, in this order, before doing anything:
1. BARBERSHOP_DESIGN_PLAN.md   (what to build and the design rules)
2. ORCA_NEXTJS_SETUP.md        (stack, how this project applies the blueprint, build order)
   SHOP_DUMMY_DATA.md           (Daily Grind's shop data, also in NEXTJS-SETUP.md §3.5)
3. NEXTJS-SETUP.md            (the .claude blueprint with the code-quality layer)

Then do ORCA_NEXTJS_SETUP.md in order:
- §2: scaffold Next.js at the project root and install the packages.
- §3: build the .claude folder and the quality config by following NEXTJS-SETUP.md steps 1-7.
- §5: build the site in phases. Route each workstream to the agent named for it, through the orchestrator.
- Run in parallel: from Phase 1 on, create one Orca workspace per lane (its own git worktree and branch) and run
  the lanes at the same time, as §5.1 describes. Merge every lane back into main at the end of each phase.
- After each phase, run the checks in §6 and fix failures before moving on. No agent reports done while `npm run check` is red.

Do not overengineer: no state library, no monorepo, no extra UI kits, no backend, and no new package without a one-line reason.
When the plan doesn't cover a choice, pick the simpler option and log it in .claude/team/DECISIONS.md.
At the end, report what was built, how to run it, which outside skills were installed, and anything that failed.
```

## 1. Stack (pinned)

| Concern | Choice | Version |
|---|---|---|
| Framework | Next.js App Router, Turbopack | 16.5.x (LTS line to late 2028) |
| UI runtime | React | 19.3.x (**stay below 19.4**, which React Three Fiber 9 needs if 3D is ever added) |
| Language | TypeScript, strict | **~6.0.3**. typescript-eslint and eslint-config-next need TypeScript below 6.1, and 7.x breaks them |
| Styling | Tailwind CSS, CSS-first config (no tailwind.config.js) | 4.3.x |
| Components | shadcn/ui CLI v4 (Base UI primitives) | latest |
| Forms | react-hook-form + zod + @hookform/resolvers | 7.94 / 4.6 / latest |
| Dates | date-fns | 4.4 |
| Icons | lucide-react | latest |
| Light / dark mode | next-themes (`class` strategy), black-and-white tokens only | 0.4.6 |
| Motion | gsap + @gsap/react (every plugin free, SplitText included) | 3.15 / 2.1 |
| 3D | **Not installed in v1.** If chosen later: three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7 | |
| Lint / format | eslint-config-next + typescript-eslint rules + jsx-a11y, Prettier + Tailwind plugin | 16.5 / 8.76 / 3.10 |
| Unit tests | Vitest + Testing Library + jsdom | 5.1 / 16.3 / 31 |
| Dead code | knip | 6.57 |
| Runtime | Node.js ≥ 20.9, Python 3 (for UI UX Pro Max) | |

Not used: Redux, Zustand, React Query, Prisma or any database, auth libraries, FullCalendar, CSS-in-JS, a monorepo.

## 2. Scaffold (project root)

The root already holds the plan files, so create-next-app may refuse to run there. Scaffold into a temporary folder and move the files up:

```bash
cd "/run/media/lemzyy/Vol 2/Projects/Barbershop_Booking_System"
npx create-next-app@latest scaffold-tmp --yes --no-agent-feedback   # npm rejects names starting with a dot
rm -rf scaffold-tmp/.git scaffold-tmp/.next    # git init happens in §5.1; .next was built for the temp path
shopt -s dotglob && mv -n scaffold-tmp/* . && rmdir scaffold-tmp && shopt -u dotglob
sed -i 's/"name": "scaffold-tmp"/"name": "barbershop-booking-system"/' package.json package-lock.json
npx shadcn@latest init -d -b base --no-monorepo   # base-nova preset, Base UI primitives, no prompts
npx shadcn@latest add -y button card badge avatar calendar dialog sheet drawer input textarea label radio-group select tabs table skeleton separator sonner tooltip
npm i react-hook-form zod @hookform/resolvers date-fns lucide-react next-themes gsap@3 @gsap/react@2
# The code-quality tools and their config come from NEXTJS-SETUP.md step 1b and §3.4.
mkdir -p research && mv "Barbershop booking website design.md" research/ 2>/dev/null || true
```

- If shadcn rejects a component name, run `npx shadcn@latest add` with no names and pick the equivalent.
- Check that `zodResolver` accepts a zod 4 schema with one small test form before building every form on it.
- Keep the `AGENTS.md` that create-next-app writes. §3 explains how it fits with the blueprint's CLAUDE.md.

## 3. Build `.claude` and the quality setup

Follow `NEXTJS-SETUP.md` steps 1 to 7 in order. It already contains:
- the barbershop PROJECT.md
- the routing table
- the adapted agents and skills
- the quality toolchain (step 1b and §3.4)
- the `quality` skill
- the auto-format hook

Keep the `AGENTS.md` that create-next-app writes, and create a root `CLAUDE.md` that contains only `@AGENTS.md`. That keeps the Next.js docs rule (read `node_modules/next/dist/docs/` before any Next.js work) and still loads `.claude/CLAUDE.md`.

**Gate before any feature work:** `npm run check` passes on the fresh scaffold.

## 4. The direction is already chosen

The research and `BARBERSHOP_DESIGN_PLAN.md` already answer the brainstorm, so don't run a full `/brainstorm`. Instead, the lead writes `.claude/team/brainstorm.md` in the blueprint's format with:
- **Direction A (chosen): "Daily Grind, black and white."** Monochrome light and dark mode, heavy italic uppercase headings, the logo's diagonal slash as the one motif, black-and-white photos, restrained GSAP, no 3D. Workstreams as in §5.
- **Direction B (not chosen):** the same plus an optional 3D hero object (design plan §6.4). Recorded so it can be picked up later.
- **Recommendation:** A. Booking speed and trust beat spectacle, and 3D would cost performance on mid-range phones.

Then start `orchestrator` with that file. The orchestrator writes `plan.md` from it, using the phases below.

## 5. Build phases (orchestrator)

Each lane lists its owner agent and the files it owns. Lanes inside a phase run in parallel and never edit each other's files.

**Next.js 16 pitfalls the first build hit** (details in `.claude/skills/nextjs/SKILL.md` "Pitfalls"; put them in every page and motion brief): `cacheComponents: true` is the scaffold default, GSAP wrappers go inside pages, never in layouts, and hero text animates transform only (text that starts at opacity 0 is skipped as LCP, the "largest paint" speed score).

**Phase 0: Foundation (lead / orchestrator, in order)**
1. §2 scaffold, then §3 `.claude`.
2. `designer`: tokens and the three themes in `globals.css`, fonts through `next/font`, the ThemeProvider. Run UI UX Pro Max with `search.py "premium barbershop booking" --design-system --stack shadcn` and reconcile its answer with design plan §6. **The plan's palettes win** unless the contrast checks fail.
3. `designer`: light and dark tokens from design plan §6.1, the theme toggle with no flash on load, and the logo: copy `brand/*.svg` into `public/brand/`, render `daily-grind-logo.svg` inline so it follows the theme colour, and use `daily-grind-sticker.svg` for the favicon and Open Graph image. Contrast-check the greys in both modes (text 4.5:1, borders 3:1) and adjust until they pass.

**Phase 1: Data and shell**
- Lane A, `manager → worker` (data): write the `slots.ts` tests first, then `lib/types.ts`, `lib/data/*` (the `DataSource` below), `lib/booking/slots.ts`, `lib/format.ts`, with the unit tests from NEXTJS-SETUP.md §3.4, plus `config/shop.ts` for **Daily Grind**. All shop data, services, barbers, reviews and mock bookings come from NEXTJS-SETUP.md §3.5, used exactly as written. Add about 300ms of fake latency so loading states show.
- Lane B, `designer` (ui): `components/site/` (Header, Footer, MobileActionBar, OpenNowBadge, HoursTable) and `app/(marketing)/layout.tsx`.

**Phase 2: Pages**
- Lane A, `designer` (ui, marketing): every page in `app/(marketing)/*` except `queue`, plus the rest of `components/site/`.
- Lane B, `designer` (ui, booking): `app/book/*`, `app/booking/*`, `components/booking/*`. Follow design plan §5 exactly. This is the most important lane.
- Lane C, `designer` (ui, admin): `app/admin/*`, `components/admin/*`, following design plan §8.
- Each designer lane ends its report with a **motion wishlist** for creative-developer.

**Phase 3: Motion, the optional module and polish**
- Lane A, `creative-developer` (motion): build the wishlist within design plan §6.3 only, in `lib/motion/` plus the `'use client'` motion wrappers. No GSAP inside the booking steps beyond step transitions, and none on `/admin`.
- Lane B, `designer` (ui): `/queue` and the Today queue panel (behind the `walkInQueue` flag), plus the empty, loading and error states and the 404 page.

**Phase 4: Light/dark proof and handover (orchestrator)**
- Walk every route in light and dark mode at 390x844 and 1366x768. There must be no colour anywhere, no unreadable text, no invisible border or icon, and no theme flash on reload.
- `grep` the code for hex colours, `bg-white`/`bg-black`/`text-white`/`text-black` and Tailwind colour classes such as `red-`, `blue-` and `amber-`. Outside the token file there must be none.
- Write `README.md`: how to run it, where Daily Grind's real content goes (`config/shop.ts`, mock data, `public/brand/`), and where the backend plugs in (`lib/data/index.ts`).

### 5.1 Parallel workspaces (how lanes run at the same time)

Phase 0 runs in the main workspace. After it, do this:
1. `git init`, commit everything on `main` (add `.next`, `node_modules`, `coverage` and `.claude/team/` to `.gitignore`), and confirm `npm run check` is green.
2. **For each lane in a phase, create one Orca workspace from `main`** on its own branch, named after the lane: `p1-data`, `p1-shell`, `p2-marketing`, `p2-booking`, `p2-admin`, `p3-motion`, `p3-polish`. In each workspace run `npm ci`, then start that lane's agent with its brief.
3. **Each lane edits only the files listed for it.** Shared files are `package.json`, `app/globals.css`, `app/layout.tsx`, `components/ui/*`, `lib/types.ts` and `config/shop.ts`, and only Phase 0 or the data lane (Phase 1) changes them. A lane that needs a change to a shared file asks the orchestrator in its report instead of making it.
4. When a lane needs its dev server, it uses its own port, so workspaces don't clash: `npm run dev -- -p 3001` for the first lane, `3002` for the second, and so on. Its e2e checks use that port. **Before briefing, check which ports are free:** `ss -ltnp`, and for any `next-server` on a port, `readlink /proc/<pid>/cwd` shows which project it belongs to. In the first build :3000 belonged to another project, so dev ran on :3001 and the performance build on :3002. Put the real port in every brief.
5. **Phase end:** each lane commits with `npm run check` green. The orchestrator merges the lane branches into `main` one at a time, runs `npm run check` on `main` after each merge, then runs the §6 checks once on `main` and removes the finished workspaces.
6. Phase 1 must be merged before Phase 2 starts, because the pages need the data layer. Phases always run in order; only the lanes inside a phase run in parallel.

**Same-folder lanes (tested in the first build, no worktrees):** lanes can also run at the same time in the main folder, as long as each owns different files. This skips `npm ci` per lane and the merges. Rules for every lane brief:
- The lead runs ONE `npm run dev`. Lanes never run `npm run build`, `npm run check` or `next dev` (two builds in one folder clash); they use the lead's server for browser checks.
- Lanes check only their own files: `npx tsc --noEmit 2>&1 | grep -E '<lane paths>'` (ignore errors in other lanes' files), and `npx eslint`, `npx prettier --write` and `npx vitest run` on their own paths.
- The lead runs the full `npm run check` between rounds.

Use worktrees (steps 1-6) when you want git history per lane. If Orca can't create workspaces, use same-folder lanes, or run the lanes one after another in the main workspace.

### Data interface (manager owns it)

```ts
// lib/data/source.ts
export interface DataSource {
  getServices(): Promise<Service[]>;
  getBarbers(): Promise<Barber[]>;
  getBarber(slug: string): Promise<Barber | null>;
  getReviews(): Promise<Review[]>;
  getAvailability(input: { serviceId: string; barberId: string | "any"; from: Date; days: number }): Promise<DayAvailability[]>;
  createBooking(input: NewBooking): Promise<Booking>;
  getBooking(id: string): Promise<Booking | null>;
  rescheduleBooking(id: string, slot: Slot): Promise<Booking>;
  cancelBooking(id: string): Promise<void>;
  listAppointments(range: { from: Date; to: Date; barberId?: string }): Promise<Booking[]>;
  updateBookingStatus(id: string, status: BookingStatus): Promise<Booking>;
  listClients(): Promise<Client[]>;
  setClientBlocked(id: string, blocked: boolean): Promise<Client>;
  getQueue(): Promise<QueueEntry[]>;
}
```

`lib/data/index.ts` exports the mock implementation. A real backend later replaces only that file.

### Folder layout (app code)

```
app/
  layout.tsx  globals.css  not-found.tsx
  (marketing)/ layout.tsx page.tsx services/ barbers/ barbers/[slug]/ gallery/ visit/ policies/ queue/
  book/ page.tsx confirmed/page.tsx
  booking/[id]/page.tsx
  admin/ layout.tsx page.tsx appointments/ hours/ services/ barbers/ clients/ settings/
components/ ui/ site/ booking/ admin/ three/(empty)
config/shop.ts
lib/ types.ts format.ts motion/ data/{source.ts,index.ts,mock/} booking/slots.ts
public/ images/ models/(empty)
```

## 6. Checks after every phase (the blueprint's chaining rules)

- **`npm run check` passes** (typecheck, lint, format, unit tests, build).
- **Fresh-eyes code review:** the orchestrator starts a read-only reviewer that did not build the code, gives it the code paths (not the builders' conclusions), and has it run the `code-review` skill on the phase's diff, in parallel with the e2e, security and performance checks below. In the first build every lane reported "verified", yet this reviewer found 13 real bugs. Findings are fixed, or logged in `team/DECISIONS.md` with a reason. Then the orchestrator runs `npm run knip`, and unused files, exports or packages are removed.
- **designer**: `impeccable detect`, then `unslop`, then screenshots at 1366x768 and 390x844 in Orca's browser.
- **e2e-tester** (Orca browser, the dev URL the lead put in the brief; `http://localhost:3000` if that port is free). Flows:
  1. Guest booking on mobile 390x844: Home, Book now, service, "Any available barber", the first free slot, details, confirmed. **Under 60 seconds, no account.**
  2. The "Book with {barber}" link from a profile skips step 2.
  3. A fully booked day offers the same time with any barber, the next date, or the waitlist.
  4. Browser Back and refresh keep the booking choices (URL params).
  5. Manage booking: reschedule, then cancel, with the policy shown.
  6. Admin on mobile: mark a client Arrived, then Done. Block a client. Edit a service price.
  7. Light/dark toggle on every page: the choice is remembered, there's no flash, the logo swaps, and nothing is unreadable or invisible.
  Any console error or 4xx/5xx fails the check.
- **performance-engineer** (verify mode) after Phase 3, or any phase with motion: LCP < 2.5s, INP < 200ms, CLS < 0.1 on `/` and `/book`. No GSAP in the `/admin` bundle.
- **security-engineer** in lean mode (NEXTJS-SETUP.md §4) once, at the end of Phase 2.
- **Re-check after fixes:** re-run the checks that found the problems (re-measure performance, re-run the failed flows) before the phase counts as done. In the first build a fix caused a performance regression that only the re-measure caught.

## 7. Do not

- Add a backend, data-persisting API routes or server actions, auth, payments or a database.
- Add a state library. URL params plus React state are enough.
- Install three / R3F, or build any 3D, unless Lems chooses Direction B.
- Edit `components/ui/*` for one page's needs. Wrap the component instead.
- Hard-code the shop name, colours, prices, hours or copy in components.
- Use any colour. Black, white and the grey tokens only, including for errors, success and the selected state (design plan §6.1).
- Grey out unavailable slots, show a tip prompt, or reveal any cost for the first time at Confirm.
- Use TypeScript 6.1+ / 7.x or React 19.4+ on this stack.
- Silence a check instead of fixing it: no `any`, `@ts-ignore`, `eslint-disable` or skipped tests without a line in `team/DECISIONS.md`.
