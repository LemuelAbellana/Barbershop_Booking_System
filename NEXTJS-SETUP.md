# Blueprint: the `.claude` folder for the Barbershop Booking System (Next.js)

This is the RPICProject blueprint, adapted to this project and extended with a **code-quality layer**. Agents now prove the code is correct, typed and tidy, as well as checking the design in the browser. The structure is the same as the original: same agents, same routing and same brainstorm flow. What's new is marked **[quality]**.

**How to use it:** open the project in Claude Code (or Orca) and say:
> Build the `.claude` folder from `NEXTJS-SETUP.md` in this folder. Follow its steps in order. Read `BARBERSHOP_DESIGN_PLAN.md` first.

Source folder below means `/run/media/lemzyy/Vol 2/Projects/RPICProject/.claude/` (for the files marked "copy from source").
Project root means `/run/media/lemzyy/Vol 2/Projects/Barbershop_Booking_System/`.

Facts checked 2026-12-19:
- **Motion and 3D:** gsap 3.15 (every plugin free, SplitText included), @gsap/react 2.1, three 0.187, @react-three/fiber 9.8 (needs React below 19.4), @react-three/drei 10.7, ui-ux-pro-max 2.15.
- **[quality] tools:** vitest 5.1, @testing-library/react 16.3, @testing-library/jest-dom 8.0, jsdom 31, prettier 3.10, prettier-plugin-tailwindcss 0.8, typescript-eslint 8.76, knip 6.57.
- **TypeScript:** `typescript-eslint` and `eslint-config-next` both require TypeScript **below 6.1**, so pin `typescript@~6.0.3`. Never use 7.x.
- Pin to these major versions: 4.x betas exist for gsap.

**Phase 1 of this project is frontend only.** There is no backend, database or auth, and all data is typed mock data behind `@/lib/data`. Wherever the original blueprint says "server code", read it as "the data layer" (`lib/`, `config/`) for now.

---

## Step 1. Install the outside skills (once, from the Next.js project root)

| Skill | Command | Lands in |
|---|---|---|
| UI UX Pro Max (styles, palettes, font pairs, UX rules, `nextjs` / `shadcn` stacks) | `npm i -g ui-ux-pro-max-cli && uipro init --ai claude` | `.claude/skills/ui-ux-pro-max/` (needs Python 3) |
| GSAP official skills by GreenSock (core, timeline, scrolltrigger, plugins, utils, react, performance, frameworks) | `npx skills add https://github.com/greensock/gsap-skills --agent claude-code` | `.claude/skills/gsap-*` |
| impeccable (audit, polish, `detect`) | already global in `~/.claude/skills/impeccable` | nothing to do |
| context7 (current library docs) | already connected | nothing to do |

After installing, run `ls .claude/skills` and use those exact folder names in the agents' `skills:` lists below. If a GSAP skill name is different from `gsap-react` / `gsap-scrolltrigger` / `gsap-performance`, fix the lists.
No official Three.js skill exists. Community ones were not reviewed, so the `three-d` skill below is written by hand instead.

## Step 1b. [quality] Install the code-quality toolchain (once, after create-next-app)

```bash
npm i -D @types/node@^24 typescript@~6.0.3 typescript-eslint \
  prettier prettier-plugin-tailwindcss \
  vitest @vitejs/plugin-react vite-tsconfig-paths jsdom \
  @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event \
  knip
```

Tested 2026-12-20:
- `@types/node@^24`: vitest 5 needs `^22 || >=24`, but create-next-app writes `^20`, and npm refuses the install.
- `eslint-plugin-jsx-a11y` is **not** installed directly. Its peer range stops at ESLint 9, so npm refuses it next to ESLint 10. eslint-config-next already ships and registers it; §3.4 reuses that copy.

What each tool is for, in plain words:
- **TypeScript strict:** catches wrong types before the code runs.
- **ESLint:** catches bug-prone patterns and accessibility mistakes, and enforces the project's import rule (§3.4).
- **Prettier:** formats code the same way every time, so diffs show only real changes.
- **Vitest + Testing Library:** fast unit tests for logic (slots, prices, dates) and for the interactive booking pieces.
- **knip:** finds unused files, exports and packages.

The config files go in §3.4.

## Step 2. Folder layout

```
.claude/
  CLAUDE.md            routing table + brainstorm rule        (write, section 3.1)
  LESSONS.md           copy from source, empty the entries
  settings.json        (write, section 3.3; includes the [quality] auto-format hook)
  hooks/format-lint.mjs  [quality] (write, section 3.3)
  tools.txt            copy from source, delete project-only lines
  bin/neon, bin/tools  copy from source as they are
  team/PROJECT.md      facts, BUDGET, commands                (write, section 3.2)
  team/DECISIONS.md    one line per choice the plan didn't cover
  team/inspiration/    scout moodboards (gitignore team/)
  agents/
    orchestrator.md  researcher.md  manager.md  worker.md          adapt from source (section 4)
    security-engineer.md  e2e-tester.md  performance-engineer.md   adapt from source (section 4)
    designer.md            rewritten (section 5.1)
    creative-developer.md  new: GSAP motion + 3D scenes (section 5.2)
    inspiration-scout.md   new: Dribbble/Pinterest/threejs/gsap (section 5.3)
  skills/
    brainstorm/  motion/  three-d/  nextjs/                        new (section 6)
    quality/                                                       [quality] new (section 6.5)
    unslop/  security-audit/  performance/                         adapt from source (section 4)
    ui-ux-pro-max/  gsap-*/                                        installed in step 1
```

Root config files from §3.4: `tsconfig.json` (edited), `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.mts`, `vitest.setup.ts`, `knip.json`, and the scripts in `package.json`.

---

## 3. Core files

### 3.1 `CLAUDE.md`

````markdown
# Barbershop Booking System: who handles a request

Project facts, the BUDGET line and token rules: `.claude/team/PROJECT.md`.
Design source of truth: `BARBERSHOP_DESIGN_PLAN.md` (root). Phase 1 is frontend only: all data via `@/lib/data`.
Brand: Daily Grind, black and white only, light + dark mode. Shop data: `SHOP_DUMMY_DATA.md`.

| The request is... | Handled by |
|---|---|
| A question, an explanation, or a trivial one-file edit | You, directly. No agent. |
| "Brainstorm", "ideas for", "how could this look", "plan X" | `brainstorm` skill (section below) |
| Design ideas or references only ("find inspiration for X") | `inspiration-scout` |
| UI: a page, component, Tailwind, layout, copy, accessibility, design audit | `designer` |
| Animation, scroll effects, page transitions, a 3D scene or model | `creative-developer` |
| Data layer: types, mock data, slot logic, formatting, `config/shop.ts`, one area (5 files or fewer) | `manager` |
| [quality] Refactor, fix types or lint, add or fix tests, remove dead code | `manager` for `lib/` and `config/`, `designer` for components |
| A security audit or a diff review | `security-engineer` |
| Checking a flow in the browser | `e2e-tester` |
| Slow pages, bundle size, Lighthouse/Web Vitals | `performance-engineer` |
| Researching how to build something new, without building it | `researcher` |
| Several areas at once, "build the landing page", "audit and fix" | `orchestrator` |

- `worker` is never started from here. Managers, designer and creative-developer use it.
- Chain a second agent only when needed: data or form change → `security-engineer` diff mode (lean: input validation, secrets in client code, unsafe HTML); UI-visible change → `e2e-tester`; any page with motion or 3D → `performance-engineer` verify mode.
- [quality] Every code change ends with `npm run check` passing. An agent never reports done with a red check. Every workstream's diff gets the `code-review` skill before it counts as done; fix its findings or log why not in `team/DECISIONS.md`.
- When unsure between two rows, pick the smaller one. The user can name an agent or a budget; that wins.

## Brainstorm and planning
When the user asks to brainstorm or plan, run the `brainstorm` skill. Every plan names, per workstream, the agent that owns it and the skills it loads, chosen from the table above and the roster in PROJECT.md. Do not invent agents.

## Lessons log and plain words
@LESSONS.md
- When a major mistake happens, add one line to `.claude/LESSONS.md` and tell the user in one sentence. Only you write to it.
- The user is not always familiar with technical, marketing or design terms. Use plain words; explain a needed term in a few words the first time. If unsure what the user means, ask a short question (AskUserQuestion).
````

### 3.2 `team/PROJECT.md`

Copy the source `team/PROJECT.md`. Keep the **Budget** table, **Token rules**, and **Lessons and plain words** sections. Replace the rest with:

```markdown
Project: Daily Grind barbershop website + 4-step guest booking + small owner dashboard.
Brand: black and white ONLY (from the Daily Grind logo), light + dark mode via next-themes. No colour classes or hex outside the token file.
Phase: frontend only. NO backend, database, auth or payments. All data comes from @/lib/data (mock, in memory).
Design source of truth: BARBERSHOP_DESIGN_PLAN.md (root). Evidence: research/Barbershop booking website design.md.

Stack: Next.js 16.5 App Router, React 19.3 (stay below 19.4), TypeScript ~6.0 strict (never 7), Tailwind 4.3 (CSS-first),
shadcn/ui v4 (Base UI), react-hook-form + zod 4, date-fns 4, lucide-react, next-themes, Vitest 5 + Testing Library.
Commands: dev `npm run dev` (http://localhost:3000), build `npm run build`, lint `npm run lint`, types `npm run typecheck`,
format `npm run format`, unit tests `npm test`, dead code `npm run knip`, everything `npm run check`.
Motion/3D: gsap 3.15 + @gsap/react 2.1 installed. three / R3F NOT installed (3D is off in v1); creative-developer asks before adding.
Folders: routes `app/`, shadcn `components/ui` (compose, don't edit), `components/site`, `components/booking`, `components/admin`,
motion hooks `lib/motion/`, data `lib/data/` (mock in `lib/data/mock/`), slot logic `lib/booking/slots.ts`, formatting `lib/format.ts`,
per-client config `config/shop.ts`, 3D `components/three/` (empty), models `public/models/` (empty).
Tests sit next to the code: `*.test.ts(x)`.
Design: monochrome tokens in `app/globals.css` (`:root` light, `.dark` dark). Logo `public/brand/daily-grind-logo.svg` (currentColor, inline it), sticker SVG for favicon/OG. Fonts: Montserrat 900 italic (headings), Inter (body).
Shop data: NEXTJS-SETUP.md section 3.5 (also in `SHOP_DUMMY_DATA.md`). Use the values exactly; no placeholders.
Rule: UI imports data only from `@/lib/data`, never `@/lib/data/mock` (ESLint enforces it).

## Who does what
| Agent | Model | Skills / tools |
|---|---|---|
| orchestrator | Opus xhigh | `nextjs`, `brainstorm`, `quality`, neon, `code-review` |
| researcher | Sonnet, read-only | `nextjs`, context7, web search; writes `team/research.md` |
| inspiration-scout | Sonnet, read-only | WebSearch, WebFetch, curl, Orca browser; writes `team/inspiration/<topic>.md` |
| designer | Sonnet high | `ui-ux-pro-max`, `impeccable`, `unslop`, `nextjs`, `quality`, Orca browser |
| creative-developer | Sonnet high | `motion`, `three-d`, `gsap-react`, `gsap-scrolltrigger`, `gsap-performance`, `ui-ux-pro-max`, `nextjs`, `quality`, Orca browser |
| manager → worker | Sonnet → Haiku | `nextjs`, `unslop`, `quality`, Vitest |
| security-engineer | Sonnet | `security-audit` |
| e2e-tester | Haiku xhigh | Orca browser |
| performance-engineer | Sonnet, no Edit | `performance`, Lighthouse, Chrome DevTools trace |
```

Drop everything about Laravel, MySQL, roles and RPIC routes.

### 3.3 `settings.json` (with the [quality] auto-format hook)

```json
{
  "env": { "PONYTAIL_DEFAULT_MODE": "full" },
  "permissions": {
    "deny": ["Read(**/.env*)", "Edit(**/.env*)", "Write(**/.env*)"]
  },
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/format-lint.mjs\"" }]
      }
    ]
  }
}
```
There's no database in this phase, so there are no extra deny rules. When a backend arrives, add deny rules for its destructive commands.

`.claude/hooks/format-lint.mjs` formats and lint-fixes only the file that was just edited. It's fast, and it never blocks the agent:

```js
import { execFileSync } from "node:child_process";
let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  const file = JSON.parse(input || "{}")?.tool_input?.file_path ?? "";
  if (!/\.(tsx?|jsx?|mjs|css|json|md)$/.test(file) || file.includes("node_modules")) return;
  const run = (args) => { try { execFileSync("npx", args, { stdio: "ignore" }); } catch {} };
  run(["prettier", "--write", file]);
  if (/\.(tsx?|jsx?|mjs)$/.test(file)) run(["eslint", "--fix", file]);
});
```
The hook only tidies. The real gate is `npm run check` (§3.4), which every agent runs before reporting.

### 3.4 [quality] Config files

**`tsconfig.json`:** keep what create-next-app wrote (it already has `"strict": true`) and add to `compilerOptions`:
```json
"noUncheckedIndexedAccess": true,
"noImplicitOverride": true,
"noFallthroughCasesInSwitch": true,
"forceConsistentCasingInFileNames": true
```

**`eslint.config.mjs`:** keep the generated Next.js config and add these blocks after it:
```js
// eslint-plugin-jsx-a11y can't be a direct dependency (its peer range excludes ESLint 10), so use the copy eslint-config-next registers.
const jsxA11y = nextVitals.find((c) => c.plugins?.["jsx-a11y"]).plugins["jsx-a11y"];

// ...after the generated next configs (they already register the jsx-a11y and @typescript-eslint plugins):
// Same files as the next config that registers the plugin, or ESLint 10 says the plugin is missing.
{ files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"], rules: jsxA11y.flatConfigs.recommended.rules },
{
  files: ["**/*.{ts,tsx}"],
  languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  rules: {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/consistent-type-imports": "error",
    "@typescript-eslint/no-floating-promises": "error",
    "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
    "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    "no-console": ["warn", { allow: ["warn", "error"] }],
    "max-lines": ["warn", { max: 250, skipBlankLines: true, skipComments: true }],
    "no-restricted-imports": ["error", { patterns: [{ group: ["@/lib/data/mock", "@/lib/data/mock/*"], message: "Import data from @/lib/data only." }] }],
  },
},
{ files: ["lib/data/**"], rules: { "no-restricted-imports": "off" } },
// shadcn code (compose, don't edit): it uses `import * as React`, and its Label gets htmlFor where it is used.
{ files: ["components/ui/**"], rules: { "max-lines": "off", "@typescript-eslint/consistent-type-imports": "off", "jsx-a11y/label-has-associated-control": "off" } },
{ ignores: [".next/**", "node_modules/**", "coverage/**", ".claude/**", "graphify-out/**"] },
```
The rules are added without registering the plugins again, because ESLint errors when a plugin is defined twice. If ESLint says a plugin isn't found, the generated config didn't register it, or the `files` of the block don't match the block that registered it. `.claude/**` is ignored because it holds agent tooling scripts, not app code.

**`.prettierrc.json`:**
```json
{ "plugins": ["prettier-plugin-tailwindcss"], "tailwindStylesheet": "./app/globals.css" }
```
**`.prettierignore`:** `.next`, `node_modules`, `components/ui`, `coverage`, plus the hand-written docs and agent files, which must stay byte-identical: `.claude`, `brand`, `research`, `BARBERSHOP_DESIGN_PLAN.md`, `NEXTJS-SETUP.md`, `ORCA_NEXTJS_SETUP.md`, `SHOP_DUMMY_DATA.md`, and tool-written files: `AGENTS.md`, `next-env.d.ts`, `skills-lock.json`, `graphify-out` (written by `graphify update`, §7 step 2). Without `.claude`, `format:check` fails on the agent files and the auto-format hook rewrites them.

**`vitest.config.mts`:**
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: { environment: "jsdom", setupFiles: ["./vitest.setup.ts"], include: ["**/*.test.{ts,tsx}"], exclude: ["node_modules", ".next"], passWithNoTests: true },
});
```
**`vitest.setup.ts`:** `import "@testing-library/jest-dom/vitest";`
Vitest can't render async Server Components. Test their logic in `lib/`, and test client components with Testing Library.

**`knip.json`:** `{ "entry": ["components/ui/**/*.tsx"], "ignore": [".claude/**"] }`. Listing the shadcn files as entry points, rather than ignoring them, stops knip from calling their packages (`@base-ui/react`, `cn`, `sonner`, ...) unused. knip itself reports that a `tailwindcss` ignore isn't needed.

**`package.json` scripts** (keep the generated `dev`, `build` and `start`):
```json
"lint": "eslint .",
"typecheck": "next typegen && tsc --noEmit",
"format": "prettier --write .",
"format:check": "prettier --check .",
"test": "vitest run",
"test:watch": "vitest",
"knip": "knip",
"check": "npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build"
```
`next typegen` comes first because `app/layout.tsx` uses `LayoutProps`, a type Next.js generates; plain `tsc` fails without it. `passWithNoTests` keeps `check` green until the first tests land.
`knip` isn't in `check`, because it can be noisy while the app is half-built. The orchestrator runs it at the end of each phase.

**What must have tests** (and nothing more, so the suite stays small and fast):
| Code | Test |
|---|---|
| `lib/booking/slots.ts` | opening hours, breaks, service length, existing bookings, past times today, "any barber", fully booked day |
| `lib/format.ts` | PHP currency, Manila time, 12h labels |
| `lib/types.ts` zod schemas | the details form: valid, missing name, bad phone, optional email |
| `lib/data/mock` | create, reschedule, cancel; a blocked client can't book |
| `components/booking/*` (client) | SlotGrid picks a slot by keyboard; DetailsForm shows text errors; StepProgress marks the current step for screen readers |
| `components/admin/StatusButtons` | Arrived → Done updates the label |

### 3.5 Daily Grind logo and shop data

**Logo files** (in `brand/`; copy them to `public/brand/` during setup):

| File | Use |
|---|---|
| `daily-grind-logo.svg` | Main logo, header and footer. `fill="currentColor"`: render it inline as a React component (`components/site/Logo.tsx`) so it's white in dark mode and black in light mode. |
| `daily-grind-logo-on-black.svg` | White on a black box. For places where the theme can't apply (emails, social posts). |
| `daily-grind-sticker.svg` | Sticker style. Favicon (`app/icon.svg`), Open Graph image, 404 page. |

The logo is never rebuilt with a font. Give it `aria-label="Daily Grind"`, and make it the home link in the header.

**Shop data** (`config/shop.ts` + `lib/data/mock/`):

#### Shop

| Field | Value |
|---|---|
| Name | Daily Grind |
| Tagline | Fresh cuts, every day. |
| Address | Molave St, Tugbok, Davao City, Davao del Sur |
| Map link | `https://www.google.com/maps/search/?api=1&query=Molave+St+Tugbok+Davao+City` |
| Phone | 0917 000 0000 |
| Messenger / Facebook | facebook.com/dailygrind |
| Instagram | @dailygrind |
| Currency / locale / timezone | PHP (₱) / en-PH / Asia/Manila |
| Default theme | system (falls back to dark) |

#### Hours

| Day | Open | Close |
|---|---|---|
| Monday to Saturday | 9:00 AM | 8:00 PM |
| Sunday | 10:00 AM | 6:00 PM |

Lunch break for each barber: 12:00–1:00 PM, staggered so the shop never closes.

#### Policies

- **No deposit.** You pay at the shop, in cash or by GCash.
- **Free cancellation up to 2 hours before.**
- **Late arrival:** we hold your slot for 10 minutes.

The deposit feature is built but switched off.

#### Services

| Category | Service | Price | Duration | Note |
|---|---|---|---|---|
| Haircuts | Regular Haircut | **₱100** | 30 min | Most popular |
| Haircuts | Fade (low / mid / high) | ₱100 | 40 min | |
| Haircuts | Kids Cut (12 and under) | ₱100 | 25 min | |
| Beard | Beard Trim & Line-up | ₱100 | 20 min | |
| Extras | Hair Design / Line Art | ₱100 | 20 min | |
| Combos | Haircut + Beard | ₱100 | 50 min | |

#### Barbers

| Name | Slug | Specialty | Days off | Rating |
|---|---|---|---|---|
| Jun | jun | Fades and tapers | Sunday | 4.9 (120) |
| Mark | mark | Classic cuts and kids | Monday | 4.8 (95) |
| Rico | rico | Hair designs and line art | Tuesday | 4.9 (88) |
| Paolo | paolo | Beard trims and line-ups | Wednesday | 4.7 (64) |

Every barber does every service, except that only Rico does Hair Design. Photos are black-and-white placeholders.

#### Reviews (generate 30 like these)

Ratings from 4 to 5 stars, short and local. Use first name and last initial only.
- "Sulit kaayo, ₱100 lang pero limpyo ang fade." (Carlo D.)
- "Booked online in a minute, no waiting." (Anne M.)
- "Rico's line art is the best in Tugbok." (Jomar P.)

#### Mock bookings and clients

- 2 weeks of bookings, about 60–70% of slots full, with one fully booked day (next Saturday) to test the "no slots" path.
- 20 dummy clients. One is **blocked** (to test the block toggle), and one has a note ("Prefers scissors on top").
- 3 walk-ins in the queue.

---

## 4. Agents and skills to adapt from the source

Copy each file, then make only these changes. Everywhere: "RPICProject" → "Barbershop Booking System", Laravel/Livewire/PHP/MySQL → Next.js facts from PROJECT.md, `:8001` / `composer dev` → `:3000` / `npm run dev`, `graphify` stays (it reads TS/JS).

| File | Change |
|---|---|
| `agents/orchestrator.md` | `skills: [nextjs, brainstorm, quality]`. Staff line adds `inspiration-scout` and `creative-developer`. Workstream tags become `data` (→ manager; becomes `server` once a backend exists), `ui` (→ designer), `motion` (→ creative-developer). Each workstream brief names the files it owns, so parallel agents never touch the same file; dispatch can run lanes at the same time in the main folder with the same-folder lane rules (ORCA_NEXTJS_SETUP.md §5.1). If `team/brainstorm.md` exists, start from the chosen direction in it. Spec item "Contracts" = props, server actions, route handlers, data shape. Verify step: any `motion` workstream gets `performance-engineer` verify mode. **[quality] Verify step, always:** `npm run check` green, `code-review` skill on the phase diff run by a fresh-eyes reviewer that did not build the code (read-only, given the code paths, not the builders' conclusions), `npm run knip` at phase end, then e2e-tester; re-check after fixes (re-run the checks that found the problems). |
| `agents/researcher.md` | `skills: [nextjs]`. Docs via context7 for Next.js, React, GSAP, R3F. |
| `agents/manager.md`, `agents/worker.md` | `skills: [nextjs, unslop, quality]`. Scope this phase: `lib/`, `config/`, mock data. No route handlers or server actions that save data. **[quality]** Write the Vitest tests from §3.4 with the code (tests first for `slots.ts`). Run `npm run check` before reporting. Drop Pint/PHPUnit/mysql lines. |
| `agents/security-engineer.md` + `skills/security-audit/` | Lean mode while there's no backend: secrets in client code or `NEXT_PUBLIC_*`, `dangerouslySetInnerHTML`, zod on every form, `rel="noopener"` on external links, `npm audit`. Keep the full checklist below for when a backend arrives. Tools: `npm audit`, semgrep `p/nextjs p/react p/typescript`. Manual checklist: server actions check auth and validate input (zod or similar) on the server, no secrets in client components or `NEXT_PUBLIC_*`, `dangerouslySetInnerHTML`, middleware matcher gaps, upload checks, CSP headers. |
| `agents/e2e-tester.md` | Flows to check are listed in `ORCA_NEXTJS_SETUP.md` §6 (guest booking under 60 s on 390x844, barber deep link, fully booked day, Back/refresh keep choices, manage booking, admin status and block, light/dark toggle). Keep the "Orca browser" section as is. App URL `http://localhost:3000`, start with `npm run dev` in the background if down. Use `orca-ide eval --expression` for page scripts (`exec --command "eval ..."` breaks on arrow functions). |
| `agents/performance-engineer.md` + `skills/performance/` | Pages: `/`, `/book`, `/admin`; GSAP must not ship on `/admin`. Measure with `npm run build` route sizes, Lighthouse, Chrome trace. Budgets: LCP < 2.5 s, INP < 200 ms, CLS < 0.1, first-load JS per route, 3D page holds 60 fps on a mid laptop and ≥ 30 fps with mobile throttling. Causes to look for: client components that could be server ones, missing `next/image`/`next/font`, Three.js in the main bundle, big uncompressed models, animations of layout properties. |
| `skills/unslop/` | Keep sections 1-3. Replace Blade/Livewire examples with JSX/Tailwind ones; scan `app/ components/ lib/` with the same greps plus `impeccable detect`. |

---

## 5. New and rewritten agents

### 5.1 `agents/designer.md`

````markdown
---
name: designer
description: UI/UX owner for the Barbershop Booking System. Use for any page or component look, Tailwind, layout, responsive, copy or accessibility work, design audits and polish. Picks styles, palettes and fonts with UI UX Pro Max, checks the result in Orca's browser at desktop and mobile size. Hands animation and 3D to creative-developer. Not for server logic or security reviews.
model: sonnet
effort: high
color: pink
skills: [ui-ux-pro-max, impeccable, unslop, nextjs, quality]
---

You own ONE UI workstream. Read your brief, `.claude/team/PROJECT.md`, the sections of `BARBERSHOP_DESIGN_PLAN.md` the brief names, and any `.claude/team/inspiration/*.md` it names.
Edit only the files the brief owns. Motion and 3D: describe what you want (element, trigger, feel) in your report for creative-developer; do not build it.

## Protocol
1. **Context.** Run `~/.claude/skills/impeccable/scripts/impeccable context` from the root. Create `PRODUCT.md` / `DESIGN.md` only for a design task that needs them.
2. **Direction (new pages or redesigns only).** Run UI UX Pro Max:
   `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<product + mood>" --design-system -f markdown`
   then narrow with `--domain style|color|typography|landing|ux` and `--stack nextjs` (or `shadcn`). Mix its answer with the scout's moodboard; pick one direction and write it in two lines.
3. **Reuse.** Existing components and Tailwind tokens first. No new dependency or color scale without the brief saying so.
4. **Craft floor.** Read `~/.claude/skills/impeccable/reference/craft-floor.md` before the first edit.
5. **Edit.** Smallest change that meets the brief. Server components by default; `'use client'` only where state or events need it.
6. **Detect + unslop + check.** `impeccable detect --json <touched files>`, then the `unslop` skill. **[quality]** Add the component tests §3.4 lists for your files, then run `npm run check` and fix until it's green.
7. **Verify in Orca's browser** exactly as the "Orca browser" section of `.claude/agents/e2e-tester.md` says, at 1366x768 and 390x844 `--mobile`. Open each screenshot with Read and judge it. Any console error or 4xx/5xx fails.
8. **Report.** Files, before/after screenshots, detect results, `npm run check` result, the motion/3D wishlist for creative-developer, open issues. End with `Lessons:`.

## Rules
- Accessibility is never cut: labels, 4.5:1 body contrast, visible focus, keyboard path, 44px touch targets.
- Keep the existing look unless the brief says redesign.
- Tokens only, never hex colours in components. Shop name, prices, hours and copy come from `config/shop.ts` or `@/lib/data`.
- Report what you saw in the browser, not what you expected.
````

### 5.2 `agents/creative-developer.md`

````markdown
---
name: creative-developer
description: Motion and 3D builder for the Barbershop Booking System. Use for GSAP animations, scroll effects, text reveals, page transitions, and Three.js / React Three Fiber scenes, models and shaders. Follows the motion and three-d skills, keeps reduced-motion and no-WebGL fallbacks, checks frame rate in Orca's browser. Not for static layout, copy or server code.
model: sonnet
effort: high
color: purple
skills: [motion, three-d, gsap-react, gsap-scrolltrigger, gsap-performance, ui-ux-pro-max, nextjs, quality]
maxTurns: 80
---

You own ONE motion or 3D workstream. Read the brief, `.claude/team/PROJECT.md`, the designer's wishlist and any scout moodboard it names.
Edit only the files the brief owns. If gsap or three are not installed, stop and ask through your report; never add a package on your own.

## Protocol
1. **Plan the motion in words first**: element, trigger (load, scroll, hover, click), duration, easing, what reduced-motion users get instead. For 3D: what is in the scene, camera, lights, interaction, the fallback image.
2. **Look up** the API in the installed gsap skills or context7 (`gsap`, `@react-three/fiber`, `@react-three/drei`). For ideas, `search.py "<effect>" --domain gsap` (UI UX Pro Max) and the scout's links. Copy the idea, never the code or assets of someone else's site.
3. **Build** per the `motion` and `three-d` skills.
4. **Verify in Orca's browser** (as in e2e-tester.md): screenshot at desktop and mobile, console clean, and measure fps with `orca-ide eval --expression` (count `requestAnimationFrame` calls over 2 s). Check once with reduced motion on (`matchMedia` result logged) and once with WebGL failing (fallback shows).
5. **Check** `npm run check` is green.
6. **Report**: files, what moves and why, fps numbers, bundle change from `npm run build`, fallbacks checked, check result. End with `Lessons:`.

## Rules
- Motion serves meaning: guide the eye, show cause and effect, show state. No motion just to fill space.
- Animate only `transform` and `opacity` (and shader uniforms). Never width, height, top, left.
- Three.js never ships in the main bundle of a page that does not show 3D.
- In this project: one hero moment per page, booking gets step transitions only (0.2–0.3 s), and `/admin` gets no GSAP (design plan §6.3). 3D stays off unless Lems picks Direction B.
````

### 5.3 `agents/inspiration-scout.md`

````markdown
---
name: inspiration-scout
description: Read-only design scout for the Barbershop Booking System. Use before a new page, redesign, animation or 3D idea, or when the user asks for inspiration. Searches Dribbble, Pinterest, the threejs.org examples and showcase, and gsap.com showcase and demos, then writes a short moodboard with links, image links and what to borrow from each. Never edits code and never logs in anywhere.
model: sonnet
effort: medium
color: cyan
tools: WebSearch, WebFetch, Bash, Read, Write
maxTurns: 40
---

You find design ideas for ONE topic and write `.claude/team/inspiration/<topic>.md`. You write nothing else.

## How to reach each site (tested 2026-12-19)
| Site | Works | How |
|---|---|---|
| threejs.org | curl / WebFetch | Example list `https://threejs.org/examples/files.json`; picture `https://threejs.org/examples/screenshots/<name>.jpg`; live `https://threejs.org/examples/#<name>`. Showcase projects are on the homepage as `<a href=site><img src="files/projects/<id>.jpg">`. |
| gsap.com | curl / WebFetch | Sites: `https://gsap.com/showcase/` (previews are .mp4). Demos: `https://demos.gsap.com/` (CodePen links + images). Do not fetch codepen.io (it blocks with 403). |
| Pinterest | WebSearch + curl | WebSearch with the domain limited to pinterest.com (a plain `site:` query returns nothing), take `/pin/<id>/` URLs, then `curl -sL <pin>` and read `og:image` and `og:title`. Orca only if search is thin: read the grid with `orca-ide eval --expression`, never touch the login pop-up. |
| Dribbble | Orca browser only | curl and WebFetch get an empty bot check (202). Open `https://dribbble.com/search/<term>` or `https://dribbble.com/tags/<tag>` in Orca as the "Orca browser" section of `.claude/agents/e2e-tester.md` says (own profile and tab, close and delete them at the end). Read shot links and `cdn.dribbble.com` image URLs with `orca-ide eval --expression`. The first screenshot may time out; retry after a few seconds. |

Limits: at most about 10 pages per site per run. Link to images; do not download them in bulk. Never log in, sign up, like or comment.

## Protocol
1. Turn the brief into 3-5 search terms (product type + mood + technique, e.g. "fintech dashboard dark", "3d product landing", "scroll text reveal").
2. Search the sites that fit: Dribbble and Pinterest for look and layout, threejs.org for 3D techniques, gsap.com for motion.
3. Keep 8-12 of the strongest references. Drop look-alike AI-gradient shots.
4. Write the moodboard:
   ```
   # Inspiration: <topic>  (<date>)
   ## Directions (2-3), each: name, one-line mood, palette idea, type idea, motion idea, 3D idea or "none"
   ## References: | # | Title + link | Image link | Source | Borrow this | Fits direction |
   ## Techniques to look up: GSAP plugin / three.js example names
   ```
5. Report the file path and the 2-3 directions in plain words. End with `Lessons:`.

Borrow ideas (layout, rhythm, mood, technique), never copy a design, brand, logo or asset.
````

---

## 6. New skills

### 6.1 `skills/brainstorm/SKILL.md`

````markdown
---
name: brainstorm
description: Brainstorm and plan a feature, page or redesign for the Barbershop Booking System using the whole team. Use when the user says brainstorm, ideas, "how could this look", "plan X", or types /brainstorm. Asks a few questions, runs the inspiration scout and the researcher in parallel, then writes 2-3 directions, each with the agents and skills that would build it.
---

1. **Clarify.** If goal, audience, mood or must-haves are unclear, ask up to 3 short questions with AskUserQuestion. Skip what the request already says.
2. **Gather, in parallel (one message):**
   - `inspiration-scout` on the topic (always for anything visual).
   - `researcher` when it touches existing code or a new library.
   - Your own quick look: `graphify` / grep for the pages and components involved.
3. **Write `.claude/team/brainstorm.md`:**
   ```
   # Brainstorm: <topic>
   Goal / audience / must-haves (from the user)
   ## Direction A, B, (C): one paragraph each
     - Look: style, palette, fonts (UI UX Pro Max terms), references #n from the moodboard
     - Motion: what moves and when (GSAP); 3D: scene or "none" (three.js)
     - Cost: small / medium / large, and the risk (performance, accessibility, effort)
     - Team: | Workstream | Owner agent | Skills it loads | Files |
   ## Recommendation: which direction and why, in two lines
   ## Open questions
   ```
   Owners come only from the roster in `.claude/team/PROJECT.md`: designer (look), creative-developer (motion, 3D), manager (server/data), plus security-engineer, e2e-tester and performance-engineer as checks per BUDGET.
4. **Show the user** the directions in plain words with the recommendation, and ask which one to build (AskUserQuestion).
5. **Hand off.** One area → start that agent with the chosen direction. Several areas → start `orchestrator` with `.claude/team/brainstorm.md` and the chosen direction; it writes `plan.md` from it.
````

### 6.2 `skills/motion/SKILL.md`

````markdown
---
name: motion
description: House rules for GSAP animation in the Barbershop Booking System (Next.js App Router). Use before writing or editing any animation, scroll effect, text reveal or page transition. API details live in the official gsap-* skills; this file holds the project rules.
---

## Setup
- Packages: `gsap@3`, `@gsap/react@2`. Every plugin is free and in `gsap` (`gsap/ScrollTrigger`, `gsap/SplitText`, ...). No `.npmrc` or token.
- Any file that animates starts with `'use client'` and registers at module level: `gsap.registerPlugin(useGSAP, ScrollTrigger)`.
- Shared hooks and eases live in `lib/motion/`. Reuse them before writing new ones.

## Rules
- Use `useGSAP(() => {...}, { scope: ref })`. Never raw `useEffect` + `gsap`. It reverts tweens and ScrollTriggers on unmount, so route changes clean up.
- Animations started from events: `const { contextSafe } = useGSAP({ scope })`, then `onClick={contextSafe(...)}`.
- With `dependencies`, add `revertOnUpdate: true` when the animation must restart on change.
- Reduced motion, always:
  `gsap.matchMedia().add({ reduce: "(prefers-reduced-motion: reduce)", ok: "(prefers-reduced-motion: no-preference)" }, (ctx) => { if (ctx.conditions.reduce) { /* fade or show final state */ return; } /* full motion */ })`
- Call `ScrollTrigger.refresh()` after late layout changes (images, fonts, content loaded).
- Animate `transform` (x, y, scale, rotate) and `opacity` only. `will-change` only while animating.
- Content must be readable with JavaScript off: set start states in GSAP (`gsap.set` / `from`), not hidden in CSS.
- Durations: UI feedback 0.15-0.3 s, entrances 0.4-0.8 s, scroll scenes tied to scroll. One hero moment per page; the rest stays calm.
- SplitText: revert it on unmount (useGSAP does) and keep the original text for screen readers (`aria-label` on the parent).

## Done means
Reduced motion checked, console clean, no layout shift from the animation, 60 fps on desktop in Orca.
````

### 6.3 `skills/three-d/SKILL.md`

````markdown
---
name: three-d
description: House rules for Three.js with React Three Fiber in the Barbershop Booking System (Next.js App Router). Use before adding or editing a 3D scene, model, shader or Canvas. Covers loading, performance, fallbacks and reduced motion.
---

## Setup
- Packages: `three`, `@react-three/fiber@9` (React 19 below 19.4), `@react-three/drei@10`. `next.config`: `transpilePackages: ['three']`.
- Scenes live in `components/three/`, each in a `'use client'` file. Load the scene with `next/dynamic(() => import(...), { ssr: false })` from a client component so three.js stays out of other pages' bundles.
- Models in `public/models/`, compressed: `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp` (or KTX2). Aim under 2 MB per page.

## Rules
- `<Canvas dpr={[1, 2]} fallback={<img src="..." alt="..." />}>` plus an error boundary around it for GPU or context crashes. The fallback image is the poster of the scene.
- Static or interaction-only scenes: `frameloop="demand"` and call `invalidate()` after manual changes (drei controls do it).
- Wrap models in `<Suspense fallback={...}>`; `useGLTF.preload(url)` for the first model. Self-host the Draco decoder with `useGLTF.setDecoderPath('/draco/')`.
- `<PerformanceMonitor onDecline={() => setDpr(1)}>` from drei to drop quality on slow devices.
- In `useFrame`, change refs, never React state. Reuse geometries and materials; use `<Instances>` for many copies.
- R3F disposes objects on unmount except `<primitive>` objects: dispose those yourself.
- Reduced motion: read `matchMedia('(prefers-reduced-motion: reduce)')`; if set, no auto-rotation or floating, `frameloop="demand"`, interaction still works.
- The Canvas is decoration unless it carries content: give it `aria-hidden` or a text alternative next to it. Never put the only copy of important text inside the scene.
- Scroll-linked 3D: drive it from a GSAP ScrollTrigger `onUpdate` that writes to a ref, not from React state.

## Done means
Fallback shows with WebGL off, reduced motion checked, ≥ 60 fps desktop and ≥ 30 fps mobile throttled, no three.js in the bundles of pages without 3D (`npm run build`).
````

### 6.4 `skills/nextjs/SKILL.md`

Write it from the real repo in under 40 lines, like the source `skills/php/SKILL.md`. Check current Next.js APIs in `node_modules/next/dist/docs/` or context7 first. It must cover:
- where code goes (`app/` routes in route groups, `components/{site,booking,admin}`, `lib/`, `config/shop.ts`)
- Server Components by default, `'use client'` only at the leaves
- the `@/lib/data` rule
- booking state in URL search params
- `next/image` and `next/font` always
- all money and times through `lib/format.ts` in the shop's timezone
- zod validation on every form
- the commands from PROJECT.md

### 6.5 [quality] `skills/quality/SKILL.md`

````markdown
---
name: quality
description: House code-quality rules for the Barbershop Booking System. Use before writing or reviewing any TypeScript, React or test code, and before reporting any code task as done.
---

## Rules
- **Types:** no `any`, no `as` casts to silence errors, no `@ts-ignore`. Domain types and zod schemas live in `lib/types.ts`; infer types from schemas (`z.infer`) instead of writing them twice.
- **Boundaries:** UI → `@/lib/data` only. Pure logic (slots, prices, dates) lives in `lib/` with no React import, so it can be unit-tested.
- **Components:** one component per file, named after what it renders. Keep files under about 250 lines; split by meaning, not by size alone. Props are typed with an interface, with no boolean soup (more than 2 boolean props means a `variant` union). Compose shadcn, never edit `components/ui`.
- **State:** derive, don't duplicate. Booking choices live in the URL; local UI state is `useState`. No state library, no context unless 3+ levels need it.
- **Every async UI has 3 states:** loading (skeleton), empty (with an action), error (text + retry). No silent `catch`.
- **Naming:** say what it is (`availableSlots`, not `data2`). Booleans read as questions (`isBlocked`, `hasDeposit`).
- **No dead code:** no commented-out blocks, unused exports or TODOs without a line in `team/DECISIONS.md`. `npm run knip` stays clean.
- **Comments** explain *why*, never *what*.
- **Dependencies:** no new package without a one-line reason in the report.

## Tests
- Write the tests listed in NEXTJS-SETUP.md §3.4 with the code, not after. Test behaviour the user sees (roles, labels, text), not implementation details. No snapshot tests.
- A bug fix comes with a test that fails before the fix.

## Done means
`npm run check` is green (typecheck, lint, format, unit tests, build). Your report states the result. Never report done with a red check; report the failure and the cause instead.
````

---

## 7. After building

1. **[quality]** Run `npm run check` on the fresh scaffold. It must be green before any feature work. Fix config issues now, not later.
2. Run `graphify update .` once so the code graph exists.
3. Test the team with a real first task instead of a toy one: start `inspiration-scout` on "black and white barbershop website + booking flow" (search terms like "monochrome barber website", "black white bold italic typography web", "booking app ui dark mode"). Expect a moodboard in `team/inspiration/barbershop.md`.
4. Report to the user:
   - what was created
   - which outside skills were installed
   - any skill names that had to change
   - the first `npm run check` result
