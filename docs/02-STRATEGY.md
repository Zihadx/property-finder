# 02 · Product Strategy

## Positioning
**ListEasy BD turns property attention into qualified conversations — and shows the agency where those conversations leak.**

## Target users
- **Primary buyer of the product:** owner/head of sales at a Dhaka residential agency (4–15 advisors) whose leads arrive from Facebook, WhatsApp and the website.
- **Daily users:** sales advisors (work the lead queue, run viewings) and the owner (reads intelligence).
- **Public users:** buyers/renters who want a shortlist that fits, and a clear next step.

## The five problems we chose (out of ten in the brief)
| Problem | Why it matters | Feature that answers it | Measurable outcome (expected, not proven) |
|---|---|---|---|
| Unqualified leads | Advisors burn time on browsers | **Buyer Brief & Match** → scored, structured lead | Share of leads that arrive with budget/timeline/financing filled |
| Slow response / lead leakage | Buyers cool off in hours | **Response-SLA radar** + “Needs attention” queue | Median first-response time; leads past SLA |
| Fragmented follow-up | Notes live in chats | **Lead desk**: status, notes, activity, next follow-up | Leads with a next action set |
| Viewing friction | Back-and-forth over WhatsApp | **Slot-based viewing booking** with conflict handling and buyer-visible status | Viewing-request → confirmed rate |
| No visibility of demand vs. stock | Wrong listings get promoted | **Inventory insights**: demand/supply by area, stale listings, price positioning | Stale-listing count, demand-per-listing |

Also addressed: **trust** — honest listing-completeness panel (never claims “verified”), transparent investment-yield assumptions, demo-data labelling.

## Deliberately NOT built
Customer database page (leads already carry contact profile), team-permissions UI, payments, fake “AI”, 3D scenes (no meaningful use; protects mobile performance), fabricated testimonials as real reviews.

## Differentiators (execute few, deeply)
1. **Buyer Brief & Match Score** — explains *why* a listing fits and where it trades off.
2. **Lead desk with SLA** — the owner sees leakage; the advisor sees what to do next.
3. **Viewing journey** both sides — slots, conflicts, approve/reschedule, buyer status page.
4. **Inventory Insights** — every metric has an action.
5. **Honest trust layer** — completeness score, labelled demo data, assumptions shown.

## Key user journeys
- *Buyer:* Home → Match (6 steps) → ranked shortlist with reasons → Book viewing (slot) → Track request in “My requests”.
- *Advisor:* Login → Overview “Needs attention” → open lead → read brief + matches → mark contacted / add note / schedule viewing.
- *Owner:* Intelligence → source quality, funnel (real counts), area demand-vs-supply → decide what to feature or reprice.

## Information architecture
Public: Home · Properties · Match (new) · Compare · Saved · Areas · Agents · Projects · Market insights · How it works · Contact · List your property.
Customer: Saved · **My requests (new)** · Profile.
Dashboard: Overview · Properties (CRUD) · Leads · Viewings · Advisors · Intelligence · Activity.

## Design direction
Keep the ivory / ink / brass / olive identity and ledger motif; make it *visible* (real fonts). Add **cinematic ink scenes** with oversized layered typography (white→soft-gray gradient type, ghost words behind foreground, masked reveals, scroll-linked word lighting), reserved for hero, manifesto, key-numbers, area marquee and footer — readable, reduced-motion safe, no scroll hijacking.
