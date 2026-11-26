# 03 · Architecture & design system notes

## Data flow
```
public forms ──▶ useBuyerActions (create-or-merge lead, slot guard) ─┐
dashboard UI ──▶ Redux reducers (status, notes, viewings, CRUD) ─────┤
                                                                      ▼
            Redux store ◀── hydrateAll ◀── redux/persist.ts (versioned localStorage)
                │
                ├── lib/inventory.ts  (seed + edits − archived + views) ─▶ explorer, detail, cards, compare, saved, match
                └── lib/crm/*         (pure: scoring · sla · matching · investment · trust · analytics)
```
- **One catalogue for all pages.** Cards use `useLiveProperty`; explorer/detail/compare/saved use `useInventory`. Dashboard edits therefore appear everywhere. Public pages keep server-rendered metadata and JSON-LD from the seed record.
- **Pure derivations.** Dashboard numbers are functions of `{leads, viewings, properties, now}`; they are testable without React (`scripts/verify-logic.ts`).
- **Relative seed.** `data/seed-crm.ts` is deterministic (seeded PRNG) and expressed relative to today, so the demo never goes stale. Bump `STORAGE_VERSION` in `redux/persist.ts` when the persisted shape changes.

## Scoring & SLA (transparent by design)
Lead score 0–100: timeline 25 · financing 20 · budget given 15 · specific listing 15 · requested viewing 15 · detailed message 5 · reachable phone 5. Tier: Hot ≥ 65, Warm ≥ 38. **Response target:** hot 1 h, others 4 h. Buyer Match score: budget 35 · area 25 · type 20 · bedrooms 10 · timing 10, with purpose/availability as hard gates.

## Design system
- **Identity kept:** ivory `#f7f4ee`, ink, muted brass accent, olive secondary, hairline borders, the “ledger” label/value motif. Off-brand navy/cyan in marketing sections was mapped back to tokens.
- **Type:** Fraunces (display, light weights at large sizes), Inter (UI), JetBrains Mono (ledger numerals) — now actually loaded.
- **Cinematic scenes** (`scene-ink`, near-black `#0c0b0a`): hero, manifesto, numbers. White→soft-gray display gradient (`.text-gradient-white`), outlined ghost words (`.text-outline-light`), and ink→stone gradient on light surfaces. They alternate with light sections for rhythm.
- **Motion rules:** every effect either reveals hierarchy (masked words), gives depth (ghost words drift on scroll), or connects reading to scroll (manifesto). No scroll-jacking, no layout shift, `prefers-reduced-motion` respected, text always available to assistive tech. No GSAP/Three.js was added — they would not have improved any of these effects and would cost mobile performance.
