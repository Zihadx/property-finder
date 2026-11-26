# ListEasy BD — lead-to-viewing platform for Bangladeshi real-estate agencies

A Next.js 16 product that turns property attention into **qualified conversations** and shows an agency **where those conversations leak**. It started as a property-finder; it is now a buyer-facing discovery site *plus* an agency desk (leads, viewings, inventory, intelligence).

> **Demo environment.** Every property, person, price and lead is fictional and generated. Data persists in *your browser* (localStorage) — see [Known limitations](#known-limitations).

| | |
|---|---|
| Stack | Next.js 16.3 (App Router, `proxy.ts`), React 19, TypeScript (strict), Tailwind 4, Redux Toolkit, react-hook-form + zod, motion, Recharts, Embla |
| Fonts | Fraunces / Inter / JetBrains Mono, **self-hosted** via Fontsource (no network fetch at build) |
| Docs | [`docs/`](docs): audit · strategy · architecture · testing · backend integration · case study |

## Run it

```bash
npm install
cp .env.example .env.local      # optional locally; REQUIRED values in production (see below)
npm run dev                     # http://localhost:3000
# production
npm run build && npm start
```

### Demo credentials (agency desk — `/dashboard`)
- Email `desk@listeasy.demo` · Password `ListEasy#2026` (the login page offers a one-tap fill)

### Environment variables (all server-only)
| Variable | Purpose | Default |
|---|---|---|
| `DEMO_ADMIN_EMAIL` | Desk sign-in email | `desk@listeasy.demo` |
| `DEMO_ADMIN_PASSWORD` | Desk sign-in password | `ListEasy#2026` |
| `DEMO_AUTH_SECRET` | HMAC key signing the session cookie. **Set in production** (`openssl rand -base64 32`); a warning is logged if missing | insecure built-in |

## What's in the product

**Buyer (public)**
- **Buyer Match** (`/match`): five questions → ranked shortlist where every card shows *why it fits* and *what it trades off* (score: budget 35 · area 25 · type 20 · bedrooms 10 · timing 10). Sharing the brief creates a structured lead.
- **Properties** with live filters/sort/pagination over the *live* inventory; **detail** pages with fit score, **Investment Snapshot** (gross yield with its assumptions shown), and an honest **listing-completeness** panel (never claims verification).
- **Inquiry** and **slot-based viewing booking** (taken slots are disabled; Fridays off). Repeat inquiries merge into the open lead instead of duplicating.
- **My requests** (`/customer/requests`): stage tracker, viewing status, advisor contact, cancel a viewing. Plus compare, saved, areas, projects, agents, market insights.

**Agency desk (`/dashboard`, signed-in)**
- **Overview**: “Needs attention now” queue (leads past their response target, due follow-ups, unconfirmed viewings), pipeline value, 30-day lead flow, honest funnel.
- **Leads**: filter/sort/search, stage + priority, **buyer brief**, **transparent score breakdown**, matched inventory, notes, follow-ups, activity log, book a viewing, log walk-in/phone leads.
- **Viewings**: confirm / decline / reschedule (conflict-aware) / complete / cancel.
- **Properties**: create, edit, inline status, feature, archive/restore — changes show on the public site immediately.
- **Intelligence**: response-time distribution, **source quality** (volume ≠ quality), **demand vs. supply by area**, and **inventory insights** that each name the listing, the evidence and the next action.
- **Advisors** and **Activity** are derived from the same records. Every number is computed from lead/viewing/property records (`lib/crm/analytics.ts`); nothing is hand-typed or scaled.

**Cinematic typography** (`components/motion/*`): masked word/character reveals, parallax “ghost” words behind foreground content, scroll-lit manifesto text, CSS marquee, count-ups. All are `prefers-reduced-motion` safe and expose real text to screen readers.

## Architecture (short)
```
types/            domain types (Lead, Viewing, BuyerBrief…)
data/             seed catalogue + deterministic, relative-to-today CRM seed (seed-crm.ts)
lib/crm/          PURE logic: scoring, SLA, matching, investment, trust, analytics, slots
lib/inventory.ts  seed + dashboard edits − archived (+ recorded views) → one catalogue for every page
redux/            slices (crm, inventory, engagement, favorites, compare) + versioned localStorage adapter
app/api/auth/*    server-validated demo login/logout (signed httpOnly cookie)
proxy.ts          gates /dashboard (layout re-checks: defence in depth)
```
Two details worth knowing: persisted state is read through a **hydration-safe `useAppSelector`** (avoids server/client mismatches under Suspense), and the persistence adapter flushes on `pagehide` so an action right before navigation isn't lost.

## Quality checks
```bash
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm run verify:logic   # seed + analytics + matching invariants (pure functions)
npm run build
# browser suites (need: pip install playwright && playwright install chromium)
npm run test:e2e       # or: bash e2e/run.sh journey.py | crud.py | motion.py | responsive.py | a11y.py
```
Results and caveats: [`docs/04-TESTING.md`](docs/04-TESTING.md).

## Known limitations
- **No shared backend.** Leads, viewings and inventory edits are stored per browser. A buyer's submission reaches the desk only in the *same browser profile* (the demo shows both sides). A real deployment replaces the adapter in `redux/persist.ts` — see [`docs/05-BACKEND-INTEGRATION.md`](docs/05-BACKEND-INTEGRATION.md).
- **Auth is one shared demo account**, not a user system. The login rate-limit is in-memory per server instance.
- **Photos are managed by link** (Unsplash/Picsum hosts are allow-listed); there is no upload storage. Property map tiles load from the network.
- **No email/SMS/WhatsApp is sent.** “Call” / “WhatsApp” open the user’s own apps; using either records the first response.
- **Yield estimates** use only the 6 rent listings in this demo catalogue and say so (“confidence: low/moderate”).
- Tested in Chromium only; not tested on real devices, Safari or Firefox. Lighthouse/bundle budgets were not measured.
- Not built on purpose: separate Customers page (the lead carries the contact profile), team-permission UI, payments, 3D scenes.

## Honesty notes about the original code
The audit found and this work removed: a hard-coded “Verified by ListEasy” claim, “150+ listings”, “1,200+ verified listings / 40+ partner agencies”, fictional testimonials shown as customer stories, a funnel multiplied ×40, and non-working social-login/“forgot password” controls. See `docs/01-AUDIT.md`.
