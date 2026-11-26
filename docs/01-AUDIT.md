# 01 · Codebase Audit — ListEasy BD (as received)

> Audit performed on the uploaded `Realstate.zip` before any change. Every finding below was verified by reading the code, running `tsc`, `eslint` and `next build`, and in several cases by tracing a data flow end-to-end.

## 1. Project overview
ListEasy BD is a frontend-first property catalogue for Bangladeshi agencies: public discovery site (home, properties, areas, agents, projects, compare, market insights, contact) plus an agency dashboard (overview, properties, leads, site visits, advisors, analytics, activity). Mock data only, no backend.

## 2. Architecture
| Area | Finding |
|---|---|
| Framework | Next.js **16.3.2**, React **19.2.8**, App Router, TypeScript strict, Tailwind **4** (`@theme inline` tokens) |
| State | Redux Toolkit: `favorites`, `compare`, `filters` (in-memory only — **lost on refresh**) |
| Data | `data/*.ts` seeds → `services/*.service.ts` (async wrappers, a good seam for a future API) |
| Forms | react-hook-form + zod (inquiry, site visit, property form, login/signup) |
| UI kit | Hand-rolled `components/ui/*` (Dialog, Sheet, Badge, Card, Carousel, Pagination) |
| Motion | framer-motion / motion, Embla carousel; hero is a 25 MB looping video |
| Build | `tsc`: 0 errors · `eslint`: 0 errors, 8 warnings (unused imports) · `next build`: passes, 31 routes |

## 3. Strengths worth preserving
- A genuinely distinctive identity in the tokens: warm ivory, deep ink, muted brass, olive, hairline borders, and the **“ledger” motif** for price/spec data.
- Clean service-layer seam (`propertyService`, etc.) — the right shape for later backend swap.
- Good property domain model, BDT lakh/crore formatting, EMI calculators, project pages (floor plans, unit availability, payment plans, construction progress).
- Compare, favourites, quick-view, JSON-LD on property pages, sitemap/robots, `prefers-reduced-motion` global rule, `:focus-visible` outline.

## 4. Problems & technical weaknesses (verified)
| # | Severity | Finding |
|---|---|---|
| T1 | **Critical** | **Public inquiries never reach the dashboard.** `inquiryService.create()` runs in the browser and pushes to a *browser-side* array; `/dashboard/leads` renders on the *server* from a different module instance. The code comment claims this works; it does not. Same for site-visit requests. |
| T2 | **Critical** | **Property create/edit does nothing** — `PropertyForm.onSubmit` shows a toast and redirects; nothing is saved. |
| T3 | **Critical** | **No auth boundary.** `/dashboard/**` is public; `/login` is a 900 ms `setTimeout` that always succeeds. |
| T4 | High | **Fabricated metric:** the conversion funnel multiplies inquiries/visits by `40` “for readable scale”. This is invented data on a business dashboard. |
| T5 | High | Dashboard “now” is hard-coded to `2026-08-23`; trends silently go empty as real time passes. Per-property `inquiries` counters are disconnected from inquiry records. |
| T6 | High | Fonts **Fraunces / Inter / JetBrains Mono are declared in CSS but never loaded** — the product renders in Georgia / system sans. The identity isn't actually visible. |
| T7 | High | Favourites / compare / filters not persisted; no “recently viewed”. |
| T8 | Medium | Brand drift: tokens say ivory/ink/brass, but marketing sections hard-code **navy + `cyan-700`** (47 uses) and `stone-*`. |
| T9 | Medium | 50 MB of video in `/public` (two 25 MB MP4s) — hurts mobile performance and deploy size. |
| T10 | Medium | Duplicate `formatBDT` (`lib/utils.ts` and `lib/currency.ts`) with different output formats (`৳ 85 Lakh` vs `৳85 Lakh`). |
| T11 | Medium | Lockfile drift: `npm ci` fails (package-lock out of sync); both `pnpm-lock.yaml` and `package-lock.json` committed. |
| T12 | Medium | Chat widget mounted on **every** route incl. dashboard; `SALES_EMAIL` is a malformed markdown string. |
| T13 | Low | 8 lint warnings; stray `console.log` of area data during build; comment blocks of TODO notes left inside `app/page.tsx`. |
| T14 | Low | Notifications are a hand-written list unrelated to real events. |

## 5. UX / UI problems
- Home page is a long stack of similar card sections; kinetic/typographic storytelling is limited to a hero.
- Contact is a generic form: the agency learns nothing about the buyer (budget, timeline, financing, purpose).
- No viewing slots — site visit is “Morning/Afternoon/Evening”, with no conflict handling and no status the buyer can follow.
- Dashboard tables have no filtering, no detail view, no status changes, no notes — read-only.
- No trust model: nothing tells a buyer what is provided vs. missing on a listing, and demo content isn't labelled.

## 6. Missing business capabilities
Buyer qualification & scoring · lead profile, notes, activity, status workflow · response-time (SLA) visibility · viewing approve/reject/reschedule · working property CRUD & archive · inventory insights · honest funnel · persistence · access control.

## 7. Recommended product direction
Reposition from “listing site” to **the lead-to-viewing operating layer for an agency**: capture a *qualified* buyer brief, route it, make the SLA visible, schedule the viewing, and show management where demand and supply diverge. → see `02-STRATEGY.md`.

## 8. Proposed architecture improvements
1. One **domain store** (Redux Toolkit) for leads, viewings, inventory overrides, engagement — persisted to `localStorage` behind a versioned adapter, hydrated after mount (no hydration mismatches).
2. **Pure derivation modules** (`lib/crm/*`): scoring, matching, SLA, analytics — all dashboard numbers computed from records, unit-testable, backend-agnostic.
3. Seed generator that is **deterministic and relative to “today”**, so the demo never goes stale.
4. Real **server-validated demo auth** (signed httpOnly cookie + Next 16 `proxy.ts`) guarding `/dashboard`.
5. Self-hosted fonts via Fontsource; brand tokens enforced across marketing sections.
6. Keep the `services/` seam as the one place a real API replaces.

## 9. Implementation phases
P1 foundations (fonts, tokens, store, seed) → P2 public flows (inquiry, viewing, match, detail, explorer) → P3 business desk (leads, viewings, inventory, intelligence) → P4 kinetic typography & motion → P5 auth & hardening → P6 QA in a real browser.
