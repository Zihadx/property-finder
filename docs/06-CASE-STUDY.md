# Case study — ListEasy BD: from a property finder to a lead-to-viewing system

> **Labelling.** This is a demo with fictional data. “Expected impact” below is *reasoned expectation*, not measured results. No business outcome has been observed.

## The business problem
A Dhaka residential agency gets enquiries from Facebook, WhatsApp, walk-ins and its website. Four things quietly cost it deals:
1. **Slow or missed replies** — an interested buyer who waits half a day has usually called someone else.
2. **Unqualified enquiries** — advisors spend the same effort on browsers and on ready buyers because every contact looks the same.
3. **Viewing back-and-forth** — scheduling happens in chat threads; conflicts and no-shows follow.
4. **No view of demand vs. stock** — management cannot tell which listings convert attention into enquiries, or which areas are under-supplied.

## Who it's for
Owners/heads of sales (read intelligence), advisors (work the queue, run viewings) and buyers/renters (want a shortlist that fits and a clear next step).

## What I received and what I found
A well-designed catalogue site with a strong visual identity — and, on audit, a *presentation layer without a product behind it*: public inquiries never reached the dashboard (server/client array split), property create/edit saved nothing, the dashboard had no access control, fonts were declared but never loaded, and several statements were invented (“Verified by ListEasy”, “150+ listings”, a funnel multiplied ×40). Full list: `docs/01-AUDIT.md`.

## Strategy
Of ten candidate problems, I chose the five that share one data flow — *brief → lead → response → viewing → insight* — and built them deeply rather than shipping many shallow features. Details: `docs/02-STRATEGY.md`.

## The solution
| Problem | Feature | Why it beats the generic alternative |
|---|---|---|
| Unqualified leads | **Buyer Match** → structured brief, explainable shortlist, transparent lead score | A contact form captures a message; this captures budget, timing, financing and intent *and* hands the buyer something useful first |
| Slow response | **Needs-attention queue + response targets** (hot 1 h / others 4 h) | Makes leakage visible per lead, not as a monthly average |
| Fragmented follow-up | **Lead desk**: stages, notes, follow-ups, activity, merge of repeat enquiries | One record per buyer, with history |
| Viewing friction | **Slot booking** with conflict prevention; buyer-visible status; approve/reschedule | Removes the thread; both sides see the same state |
| No demand insight | **Intelligence**: source quality, demand vs. supply by area, listing findings with a named next action | Every metric ends in a decision |
| Trust deficit | **Listing completeness** (not “verified”), assumptions on yield estimates, demo labels | Says only what the record supports |

**Architecture:** pure, testable derivation modules; one catalogue for every page; a single persistence seam ready to swap for an API (`docs/05-BACKEND-INTEGRATION.md`). **Experience:** an ivory/ink/brass identity extended with cinematic typographic scenes — masked reveals, ghost words behind foreground content, a scroll-lit manifesto — all reduced-motion safe.

## Verified, and not
Verified in a real browser: the full buyer → advisor → owner journey (30 checks), CRUD consistency across public and desk (17), motion visibility (11), overflow and console errors on 25 routes at three widths, accessibility via axe. Honest gaps: real photography, maps, other browsers/devices and performance budgets were not verified (`docs/04-TESTING.md`).

## Expected impact (expected, not proven)
- **Faster first response** — because overdue leads are surfaced and targeted.
- **Higher share of enquiries arriving with budget/timing/financing** — because the brief is the entry point for buyers who use it.
- **Fewer scheduling messages and clashes** — slots are chosen from live availability.
- **Better listing decisions** — price and presentation flags tied to evidence.
Measuring these would need a pilot with a real agency: baseline median response time, % of leads with a brief, viewing confirmation rate, and time-to-viewing.

## Why this is more than a listing website
A listing site's job ends when the visitor finds a property. This product's job continues until the agency has answered, qualified, scheduled and learned from that visitor — and it shows the owner where that chain breaks.
