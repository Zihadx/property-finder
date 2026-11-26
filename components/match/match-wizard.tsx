"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CircleAlert, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SplitReveal } from "@/components/motion/split-reveal";
import { SiteVisitDialog } from "@/components/property/site-visit-dialog";
import { useInventory } from "@/lib/inventory";
import { matchAll, type MatchResult } from "@/lib/crm/matching";
import { useBuyerActions } from "@/lib/crm/use-buyer-actions";
import { BD_PHONE_REGEX } from "@/lib/schemas";
import { areas } from "@/data/areas";
import { formatBDT, cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { clearBrief, setBrief } from "@/redux/slices/engagementSlice";
import type { BuyerBrief, BuyerFinancing, BuyerIntent, BuyerTimeline, PropertyCategory } from "@/types/inquiry";

const SALE_BUDGETS = [
  { label: "Up to ৳50 Lakh", min: 0, max: 5_000_000 },
  { label: "৳50 Lakh – ৳1 Crore", min: 5_000_000, max: 10_000_000 },
  { label: "৳1 – 2 Crore", min: 10_000_000, max: 20_000_000 },
  { label: "৳2 – 3 Crore", min: 20_000_000, max: 30_000_000 },
  { label: "৳3 Crore and above", min: 30_000_000, max: 500_000_000 },
];
const RENT_BUDGETS = [
  { label: "Up to ৳30,000 / month", min: 0, max: 30_000 },
  { label: "৳30,000 – ৳60,000", min: 30_000, max: 60_000 },
  { label: "৳60,000 – ৳1 Lakh", min: 60_000, max: 100_000 },
  { label: "৳1 Lakh and above", min: 100_000, max: 5_000_000 },
];
const TIMELINES: BuyerTimeline[] = ["Immediately", "1–3 months", "3–6 months", "Just exploring"];
const FINANCING: { v: BuyerFinancing; hint: string }[] = [
  { v: "Cash", hint: "No loan needed" },
  { v: "Bank loan", hint: "Pre-approved or planning to apply" },
  { v: "Need guidance", hint: "Help me understand options" },
];
const CATEGORIES: { v: PropertyCategory; label: string; hint: string }[] = [
  { v: "residential", label: "Homes", hint: "Apartments, duplexes, penthouses" },
  { v: "land", label: "Land & plots", hint: "Build or hold" },
  { v: "commercial", label: "Commercial", hint: "Shops, offices, spaces" },
];

const STEPS = ["Goal", "Kind", "Where", "Budget", "Timing"] as const;

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phone: z.string().trim().regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi phone number"),
});
type ContactValues = z.infer<typeof contactSchema>;

interface Draft {
  purpose: "Sale" | "Rent";
  intent: BuyerIntent;
  categories: PropertyCategory[];
  areas: string[];
  budgetIdx: number | null;
  bedrooms: number;
  timeline: BuyerTimeline | null;
  financing: BuyerFinancing | null;
}
const EMPTY: Draft = { purpose: "Sale", intent: "Personal use", categories: ["residential"], areas: [], budgetIdx: null, bedrooms: 2, timeline: null, financing: null };

export function MatchWizard() {
  const dispatch = useAppDispatch();
  const savedBrief = useAppSelector((s) => s.engagement.brief);
  const hydrated = useAppSelector((s) => s.crm.hydrated);
  const { properties } = useInventory();
  const [step, setStep] = React.useState(0);
  const [d, setD] = React.useState<Draft>(EMPTY);
  const [showResults, setShowResults] = React.useState(false);
  const [activeBrief, setActiveBrief] = React.useState<BuyerBrief | null>(null);
  const headingRef = React.useRef<HTMLDivElement>(null);

  const budgets = d.purpose === "Sale" ? SALE_BUDGETS : RENT_BUDGETS;
  const canNext =
    (step === 0) ||
    (step === 1 && d.categories.length > 0) ||
    (step === 2) ||
    (step === 3 && d.budgetIdx !== null) ||
    (step === 4 && d.timeline !== null && d.financing !== null);

  const results = React.useMemo(() => (activeBrief ? matchAll(properties, activeBrief) : []), [activeBrief, properties]);
  const closest = React.useMemo(() => (activeBrief && results.length === 0 ? matchAll(properties, activeBrief, 0).slice(0, 3) : []), [activeBrief, results.length, properties]);

  function finish() {
    const b = budgets[d.budgetIdx ?? 0];
    const brief: BuyerBrief = {
      purpose: d.purpose, intent: d.intent, categories: d.categories, areas: d.areas,
      budgetMin: b.min, budgetMax: b.max, bedrooms: d.categories.includes("residential") ? d.bedrooms : 0,
      timeline: d.timeline!, financing: d.financing!,
    };
    const m = matchAll(properties, brief);
    dispatch(setBrief({ brief, matchIds: m.map((x) => x.property.id) }));
    setActiveBrief(brief);
    setShowResults(true);
    requestAnimationFrame(() => headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function restart() {
    dispatch(clearBrief());
    setActiveBrief(null);
    setShowResults(false);
    setD(EMPTY);
    setStep(0);
  }

  const toggle = <T,>(arr: T[], v: T, max = 99) => (arr.includes(v) ? arr.filter((x) => x !== v) : arr.length >= max ? arr : [...arr, v]);

  if (!hydrated) return <div className="min-h-[24rem]" aria-busy="true" />;

  if (showResults && activeBrief) {
    return <Results brief={activeBrief} results={results} closest={closest} onRestart={restart} headingRef={headingRef} />;
  }

  return (
    <div ref={headingRef} className="mx-auto w-full max-w-3xl scroll-mt-24">
      {savedBrief && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-4 text-sm">
          <span className="text-muted-foreground">You have a saved brief ({savedBrief.purpose === "Sale" ? "buy" : "rent"}, {savedBrief.timeline.toLowerCase()}).</span>
          <Button size="sm" variant="outline" onClick={() => { setActiveBrief(savedBrief); setShowResults(true); }}>See its matches</Button>
        </div>
      )}

      <ol className="mb-10 grid grid-cols-5 gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("border-t-2 pt-2 text-[0.6875rem] uppercase tracking-[0.14em]", i <= step ? "border-foreground text-foreground" : "border-border text-muted-foreground")}>
            <span className="hidden sm:inline">{i + 1} · </span>{s}
          </li>
        ))}
      </ol>

      <div key={step} className="min-h-[22rem]">
        {step === 0 && (
          <Question title={"What are you\nlooking to do?"}>
            <Choices>
              {(["Sale", "Rent"] as const).map((p) => (
                <Choice key={p} selected={d.purpose === p} onClick={() => setD({ ...d, purpose: p, budgetIdx: null })} title={p === "Sale" ? "Buy" : "Rent"} hint={p === "Sale" ? "Own a property" : "Monthly lease"} />
              ))}
            </Choices>
            <p className="ledger-label mb-3 mt-8">And it’s for</p>
            <Choices>
              {(["Personal use", "Investment"] as const).map((p) => (
                <Choice key={p} selected={d.intent === p} onClick={() => setD({ ...d, intent: p })} title={p} hint={p === "Investment" ? "Rental income or resale" : "I or my family will use it"} />
              ))}
            </Choices>
          </Question>
        )}

        {step === 1 && (
          <Question title={"What kind of\nproperty?"} sub="Choose one or more.">
            <Choices cols={3}>
              {CATEGORIES.map((c) => (
                <Choice key={c.v} selected={d.categories.includes(c.v)} onClick={() => setD({ ...d, categories: toggle(d.categories, c.v) })} title={c.label} hint={c.hint} multi />
              ))}
            </Choices>
            {d.categories.includes("residential") && (
              <div className="mt-8">
                <p className="ledger-label mb-3">Minimum bedrooms</p>
                <div role="radiogroup" aria-label="Minimum bedrooms" className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={d.bedrooms === n} onClick={() => setD({ ...d, bedrooms: n })} className={cn("h-12 w-12 border text-sm transition-colors", d.bedrooms === n ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground")}>{n}{n === 5 ? "+" : ""}</button>
                  ))}
                </div>
              </div>
            )}
          </Question>
        )}

        {step === 2 && (
          <Question title={"Where would\nyou like to be?"} sub="Pick up to four areas, or stay flexible.">
            <div className="flex flex-wrap gap-2">
              {areas.map((a) => {
                const on = d.areas.includes(a.slug);
                return (
                  <button key={a.slug} type="button" aria-pressed={on} onClick={() => setD({ ...d, areas: toggle(d.areas, a.slug, 4) })} className={cn("h-11 border px-4 text-sm transition-colors", on ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground")}>{a.name}</button>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">{d.areas.length === 0 ? "No preference — we’ll rank across all of Dhaka." : `${d.areas.length} of 4 selected`}</p>
          </Question>
        )}

        {step === 3 && (
          <Question title={d.purpose === "Sale" ? "What’s your\nbudget?" : "What’s your\nmonthly budget?"} sub="A range is fine. Matches slightly over it are flagged, not hidden.">
            <div role="radiogroup" aria-label="Budget" className="grid gap-2">
              {budgets.map((b, i) => (
                <button key={b.label} type="button" role="radio" aria-checked={d.budgetIdx === i} onClick={() => setD({ ...d, budgetIdx: i })} className={cn("flex h-14 items-center justify-between border px-5 text-left text-sm transition-colors", d.budgetIdx === i ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground")}>
                  {b.label}{d.budgetIdx === i && <Check className="h-4 w-4" />}
                </button>
              ))}
            </div>
          </Question>
        )}

        {step === 4 && (
          <Question title={"When, and\nhow will you pay?"}>
            <p className="ledger-label mb-3">Timeline</p>
            <Choices cols={2}>
              {TIMELINES.map((t) => <Choice key={t} selected={d.timeline === t} onClick={() => setD({ ...d, timeline: t })} title={t} />)}
            </Choices>
            <p className="ledger-label mb-3 mt-8">Financing</p>
            <Choices cols={3}>
              {FINANCING.map((f) => <Choice key={f.v} selected={d.financing === f.v} onClick={() => setD({ ...d, financing: f.v })} title={f.v} hint={f.hint} />)}
            </Choices>
          </Question>
        )}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ArrowLeft className="h-4 w-4" /> Back</Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>Continue <ArrowRight className="h-4 w-4" /></Button>
        ) : (
          <Button onClick={finish} disabled={!canNext}>Show my matches <ArrowRight className="h-4 w-4" /></Button>
        )}
      </div>
    </div>
  );
}

function Question({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <SplitReveal as="h2" text={title} immediate className="font-display text-4xl leading-[1.02] tracking-[-0.03em] text-foreground sm:text-6xl" />
      {sub && <p className="mt-4 text-sm text-muted-foreground">{sub}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

function Choices({ children, cols = 2 }: { children: React.ReactNode; cols?: 2 | 3 }) {
  return <div role="group" className={cn("grid gap-3", cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>{children}</div>;
}

function Choice({ selected, onClick, title, hint, multi }: { selected: boolean; onClick: () => void; title: string; hint?: string; multi?: boolean }) {
  return (
    <button type="button" role={multi ? undefined : "radio"} aria-checked={multi ? undefined : selected} aria-pressed={multi ? selected : undefined} onClick={onClick} className={cn("flex min-h-[4.5rem] flex-col items-start justify-center border p-4 text-left transition-colors", selected ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground")}>
      <span className="font-display text-lg">{title}</span>
      {hint && <span className={cn("mt-0.5 text-xs", selected ? "text-background/70" : "text-muted-foreground")}>{hint}</span>}
    </button>
  );
}

/* --------------------------------------------------------------- results */

function Results({ brief, results, closest, onRestart, headingRef }: { brief: BuyerBrief; results: MatchResult[]; closest: MatchResult[]; onRestart: () => void; headingRef: React.RefObject<HTMLDivElement | null> }) {
  const actions = useBuyerActions();
  const [sent, setSent] = React.useState<{ ref: string; merged: boolean } | null>(null);
  const [visit, setVisit] = React.useState<MatchResult | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });
  const list = results.length ? results.slice(0, 6) : closest;

  async function send(v: ContactValues) {
    await new Promise((r) => setTimeout(r, 300));
    const top = list.slice(0, 3);
    const res = actions.submitBrief({ brief, name: v.name, phone: v.phone, matchedPropertyIds: top.map((m) => m.property.id), agentId: top[0]?.property.agentId });
    setSent({ ref: res.leadId.replace("inq-", "").toUpperCase(), merged: res.merged });
    toast.success(res.merged ? "Brief updated" : "Brief sent to an advisor");
  }

  return (
    <div ref={headingRef} className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="ledger-label mb-3">Your matches</p>
          <SplitReveal as="h2" immediate text={results.length ? `${results.length} propert${results.length === 1 ? "y fits" : "ies fit"}\nyour brief.` : "Nothing fits\nexactly — yet."} className="font-display text-4xl leading-[1.02] tracking-[-0.03em] text-foreground sm:text-6xl" />
        </div>
        <Button variant="outline" size="sm" onClick={onRestart}><RotateCcw className="h-3.5 w-3.5" /> Start over</Button>
      </div>
      {!results.length && <p className="mt-4 max-w-xl text-sm text-muted-foreground">No available listing meets your budget, area and type together. Here are the closest options and what gives — or share your brief and an advisor will look for off-market matches.</p>}
      <p className="mt-4 text-xs text-muted-foreground">Scores are out of 100: budget 35 · area 25 · type 20 · bedrooms 10 · timing 10. Each card shows exactly why.</p>

      <ul className="mt-10 grid gap-6 lg:grid-cols-2">
        {list.map((m) => (
          <li key={m.property.id} className="flex flex-col border border-border bg-surface">
            <div className="relative aspect-[16/9] overflow-hidden bg-surface-muted">
              <Image src={m.property.images[0]} alt={m.property.title} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
              <span className="ledger-value absolute left-3 top-3 bg-background px-2.5 py-1.5 text-sm text-foreground">{m.score}% match</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <Link href={`/properties/${m.property.slug}`} className="font-display text-xl text-foreground hover:text-accent-strong">{m.property.title}</Link>
              <p className="ledger-value mt-1 text-sm text-muted-foreground">{formatBDT(m.property.price)}{m.property.purpose === "Rent" ? " / month" : ""} · {m.property.location.area}</p>
              <ul className="mt-4 space-y-1.5 text-sm">
                {m.reasons.slice(0, 4).map((r) => <li key={r} className="flex gap-2 text-foreground"><Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />{r}</li>)}
                {m.tradeoffs.map((r) => <li key={r} className="flex gap-2 text-muted-foreground"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />{r}</li>)}
              </ul>
              <div className="mt-5 flex gap-3 pt-1">
                <Button size="sm" onClick={() => setVisit(m)}>Book a viewing</Button>
                <Button size="sm" variant="outline" asChild><Link href={`/properties/${m.property.slug}`}>Details</Link></Button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <section aria-labelledby="send-h" className="mt-16 border border-border bg-surface p-6 sm:p-10">
        {sent ? (
          <div role="status" className="max-w-xl">
            <p className="font-display text-2xl text-foreground">{sent.merged ? "Your brief was updated." : "Your brief is with an advisor."}</p>
            <p className="mt-2 text-sm text-muted-foreground">Reference <span className="ledger-value text-foreground">{sent.ref}</span>. They’ll contact you with this exact shortlist — no need to repeat yourself.</p>
            <Button asChild size="sm" variant="outline" className="mt-5"><Link href="/customer/requests">Track my request</Link></Button>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h3 id="send-h" className="font-display text-2xl text-foreground">Want a person to take it from here?</h3>
              <p className="mt-2 text-sm text-muted-foreground">Share this brief and your shortlist with an advisor. They’ll see your budget, timing and matches before they call — so the first conversation is useful.</p>
            </div>
            <form onSubmit={handleSubmit(send)} className="flex flex-col gap-4" noValidate>
              <label className="block"><span className="ledger-label mb-2 block">Full name</span><Input autoComplete="name" {...register("name")} />{errors.name && <span role="alert" className="mt-1 block text-xs text-danger">{errors.name.message}</span>}</label>
              <label className="block"><span className="ledger-label mb-2 block">Phone</span><Input inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...register("phone")} />{errors.phone && <span role="alert" className="mt-1 block text-xs text-danger">{errors.phone.message}</span>}</label>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send my brief"}</Button>
              <p className="text-xs text-muted-foreground">Demo: stored in this browser and shown on the advisor desk. No message is sent.</p>
            </form>
          </div>
        )}
      </section>

      {visit && <SiteVisitDialog open onClose={() => setVisit(null)} propertyId={visit.property.id} agentId={visit.property.agentId} propertyTitle={visit.property.title} />}
    </div>
  );
}
