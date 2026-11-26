"use client";

import Link from "next/link";
import { Check, CircleAlert, Minus, Target } from "lucide-react";
import { useAppSelector } from "@/redux/hooks";
import { matchProperty } from "@/lib/crm/matching";
import { investmentSnapshot } from "@/lib/crm/investment";
import { listingCompleteness } from "@/lib/crm/trust";
import { useInventory } from "@/lib/inventory";
import { formatBDT } from "@/lib/utils";
import type { Property } from "@/types/property";

/** Shown only when the visitor has completed Buyer Match: how well THIS property fits their brief. */
export function MatchCard({ property }: { property: Property }) {
  const brief = useAppSelector((s) => s.engagement.brief);
  if (!brief) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-border-strong p-5">
        <div className="flex items-start gap-3">
          <Target className="mt-0.5 h-5 w-5 text-accent-strong" strokeWidth={1.5} />
          <div>
            <p className="text-sm font-medium text-foreground">How well does this fit you?</p>
            <p className="text-xs text-muted-foreground">Answer five questions and see a score with reasons.</p>
          </div>
        </div>
        <Link href="/match" className="text-sm text-accent-strong hover:underline">Find my match →</Link>
      </div>
    );
  }
  const m = matchProperty(property, brief);
  if (!m) {
    return (
      <div className="border border-border p-5 text-sm text-muted-foreground">
        This listing is outside your saved brief ({property.purpose !== brief.purpose ? `you’re looking to ${brief.purpose === "Sale" ? "buy" : "rent"}` : "it isn’t available"}). <Link href="/match" className="text-accent-strong hover:underline">Update brief</Link>
      </div>
    );
  }
  return (
    <div className="border border-border bg-surface p-5">
      <div className="flex items-baseline justify-between">
        <p className="ledger-label">Fit with your brief</p>
        <p className="ledger-value text-3xl text-foreground">{m.score}<span className="text-base text-muted-foreground">/100</span></p>
      </div>
      <ul className="mt-4 space-y-1.5 text-sm">
        {m.reasons.map((r) => <li key={r} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />{r}</li>)}
        {m.tradeoffs.map((r) => <li key={r} className="flex gap-2 text-muted-foreground"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />{r}</li>)}
      </ul>
    </div>
  );
}

/** Gross-yield estimate with its assumptions on the face of the card. */
export function InvestmentCard({ property }: { property: Property }) {
  const { properties } = useInventory();
  const snap = investmentSnapshot(property, properties);
  if (!snap) return null;
  return (
    <div className="border border-border bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="ledger-label">Investment snapshot · estimate</p>
        <span className="text-xs text-muted-foreground">Confidence: {snap.confidence}</span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-4">
        <div><dt className="text-xs text-muted-foreground">Gross yield</dt><dd className="ledger-value mt-1 text-2xl text-foreground">{snap.grossYieldPct.toFixed(1)}%</dd></div>
        <div><dt className="text-xs text-muted-foreground">Est. rent / month</dt><dd className="ledger-value mt-1 text-lg text-foreground">{formatBDT(snap.estMonthlyRent)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Rent / sqft</dt><dd className="ledger-value mt-1 text-lg text-foreground">৳{Math.round(snap.rentPerSqft)}</dd></div>
      </dl>
      <ul className="mt-4 space-y-1 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        {snap.assumptions.map((a) => <li key={a} className="flex gap-2"><Minus className="mt-1 h-3 w-3 shrink-0" />{a}</li>)}
      </ul>
    </div>
  );
}

/** Replaces the former hard-coded “Verified by ListEasy BD” — says only what the record itself shows. */
export function TrustPanel({ property }: { property: Property }) {
  const { checks, score } = listingCompleteness(property);
  return (
    <section aria-labelledby="trust-h" className="border-t border-border/50 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="trust-h" className="font-display text-lg tracking-[-0.02em] text-foreground">What this listing tells you</h2>
        <span className="ledger-value text-sm text-foreground">{score}% complete</span>
      </div>
      <ul className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-2 text-sm">
            {c.passed ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> : <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
            <span><span className="text-foreground">{c.label}</span> <span className="text-muted-foreground">· {c.detail}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-2xl text-xs leading-relaxed text-muted-foreground">
        This measures how much the agency has filled in — not legal or title verification. Ask your advisor for the title deed, mutation record and approvals, and have them checked independently before paying anything.
        <span className="mt-1 block text-caption-foreground">Demo site: all listings, people and prices are fictional.</span>
      </p>
    </section>
  );
}
