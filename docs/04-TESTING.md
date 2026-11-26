# 04 · Testing record

Everything below was **actually run** against the production build (`next build` → `next start`) in headless **Chromium** via Playwright, on the final code. Suites live in `e2e/`; pure-logic checks in `scripts/`.

## Results
| Check | Result |
|---|---|
| `tsc --noEmit` | 0 errors |
| `eslint` | 0 errors, 0 warnings (baseline had 8 warnings) |
| `next build` | passes, 63 static pages generated |
| `scripts/verify-logic.ts` | all invariants pass (unique IDs, no future leads, no response-before-creation, **no double-booked slots**, funnel monotonic, matching gates/ranking, plausible week-over-week and SLA numbers) |
| `e2e/journey.py` | **30/30** — buyer inquiry → duplicate merge → slot booking → Buyer Match → brief → desk login (wrong password rejected, `httpOnly` cookie) → lead appears with note/brief/matches → stage change → note → viewing confirm → overview/intelligence render |
| `e2e/crud.py` | **17/17** — API login 200/401/400; property create (validation + image-host rule) → appears on public search and detail; price + status edits reflected publicly; seed listing set Sold reflected; archive hides from public; reset restores seed; sign-out re-gates the dashboard |
| `e2e/motion.py` | **11/11** — every masked word ends visible (normal + reduced motion), marquee stops under reduced motion, scroll-linked manifesto fully lights, no console errors |
| `e2e/responsive.py` | **0 problems** — 25 routes × 375 / 768 / 1440 px: no horizontal overflow, no console/page errors |
| `e2e/hydration.py` | 0 hydration errors on 25 routes |
| `e2e/a11y.py` (axe-core, WCAG 2 A/AA + best-practice) | 0 serious/critical on every page **except** the home manifesto's *intentional* dimmed words (see below) |

## Bugs found by testing (and fixed)
1. **Lost write on fast navigation** — persistence was debounced; an action right before leaving the page was dropped. Now flushes on `pagehide`/`visibilitychange`.
2. **Hydration mismatch (React #418) with persisted data** — components inside Suspense could hydrate *after* stored state loaded. Fixed at the source with a hydration-safe `useAppSelector`.
3. **Masked text never appeared** — `whileInView` observed a word translated outside its `overflow:hidden` mask (fully clipped, never intersects). Reveals now observe the static wrapper.
4. **`CountUp` text mismatch under reduced motion.**
5. **Header collision** — centred nav overlapped the action cluster between 768–1500 px once real fonts loaded. Now a flex layout, verified at 6 widths.
6. **Table overflow** — `sr-only` labels escaped their scroll container and widened the page.
7. **Accessibility:** closed dropdown links were focusable (`inert` added), `aria-label` on `<p>`, missing `<h1>`/`<main>`, faded-alpha text colours.
8. Stale server process masked a rebuild during testing (harness issue, fixed in `e2e/run.sh`).

## Not tested / caveats (please read)
- **Real photography:** this sandbox cannot reach Unsplash, so image requests were answered with neutral placeholders. Layout/aspect handling is verified; whether each photo suits its property was **not** visually checked.
- **Maps:** tile requests were blocked in tests; map rendering is unverified here.
- **Browsers/devices:** Chromium only. No Safari, Firefox or physical devices. Touch behaviour was emulated, not hand-tested.
- **Performance:** hero video reduced 48.7 MB → 2.9 MB (re-encoded); Lighthouse and bundle budgets were **not** measured.
- **Axe on the manifesto:** words start dimmed and brighten with scroll by design; axe samples that transient state. The complete text is in an `sr-only` node and every word reaches full contrast. A product decision, not a defect — switch off by raising the floor opacity in `components/motion/scroll-words.tsx`.
- The logic script and e2e suites are scripts, not a unit-test framework; there is no CI config.
