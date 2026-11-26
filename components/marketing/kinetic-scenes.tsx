"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GhostWord } from "@/components/motion/ghost-word";
import { ScrollWords } from "@/components/motion/scroll-words";
import { SplitReveal, CharReveal } from "@/components/motion/split-reveal";
import { Marquee } from "@/components/motion/marquee";
import { CountUp } from "@/components/motion/count-up";
import { areas } from "@/data/areas";
import { agents } from "@/data/agents";
import { properties as seed } from "@/data/properties";
import { useInventory } from "@/lib/inventory";

/* ------------------------------------------------------------- manifesto */

const PRINCIPLES = [
  { n: "01", t: "Brief first", d: "Tell us budget, timing and financing once. Every shortlist and every advisor call starts from it." },
  { n: "02", t: "Answered fast", d: "Hot enquiries carry a one-hour reply target. Anything slipping is surfaced to the team, not buried." },
  { n: "03", t: "Plain about the data", d: "Listings show what has actually been provided. Estimates show their assumptions. Demo content says it is demo." },
];

export function ManifestoScene() {
  return (
    <section className="scene-ink relative isolate overflow-hidden">
      <GhostWord text="Why" tone="dark" outline drift={18} className="-top-[4vw] right-[-4%] text-[34vw] opacity-60" />
      <div className="relative mx-auto max-w-[1400px] px-6 py-28 sm:px-8 sm:py-40 lg:px-12">
        <p className="mb-10 flex items-center gap-4 text-[0.6875rem] uppercase tracking-[0.3em] text-white/50">
          <span aria-hidden="true" className="h-px w-10 bg-accent" /> The idea
        </p>
        <ScrollWords
          className="max-w-5xl font-display text-[clamp(2rem,5.6vw,5rem)] font-light leading-[1.04] tracking-[-0.035em] text-white"
          emphasis={["you", "fast", "person"]}
          text="Most property sites show you listings. We start with you — your budget, your timing, your questions — and make sure every enquiry reaches a person who can answer it, fast. Listings are the easy part. The follow-up is where it is won or lost."
        />
        <dl className="mt-24 grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:mt-32 md:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div key={p.n} className="bg-[#0c0b0a] p-7 sm:p-9">
              <dt className="flex items-baseline gap-4">
                <span className="ledger-value text-xs text-accent">{p.n}</span>
                <span className="font-display text-2xl text-white">{p.t}</span>
              </dt>
              <dd className="mt-4 text-sm leading-relaxed text-white/55">{p.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ match band */

export function MatchBand() {
  return (
    <section className="relative isolate overflow-hidden border-y border-border bg-background">
      <GhostWord text="Match" tone="light" drift={16} className="-bottom-[0.1em] left-[-3%] text-[30vw] opacity-[0.16]" />
      <div className="relative mx-auto grid max-w-[1400px] gap-10 px-6 py-24 sm:px-8 sm:py-32 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:px-12">
        <SplitReveal as="h2" text={"Don’t scroll 25 listings.\nTell us what you need."} className="font-display text-[clamp(2.4rem,6.2vw,5.6rem)] font-light leading-[0.98] tracking-[-0.045em] text-foreground" />
        <div className="lg:pb-3">
          <p className="max-w-md text-sm leading-7 text-muted-foreground">
            Five questions. A ranked shortlist that shows <em>why</em> each property fits — and what it trades off. Share it with an advisor and they already know what you are looking for.
          </p>
          <Link href="/match" className="group mt-8 inline-flex h-14 items-center gap-6 bg-foreground px-7 text-xs font-medium uppercase tracking-[0.18em] text-background transition-colors hover:bg-primary-hover">
            Find my match
            <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- area marquee */

export function AreaMarquee() {
  const first = areas.slice(0, Math.ceil(areas.length / 2));
  const second = areas.slice(Math.ceil(areas.length / 2));
  const word = (name: string, ghost: boolean) => (
    <span className={ghost ? "text-outline-dark text-transparent" : "text-gradient-ink"}>{name}</span>
  );
  const row = (list: typeof areas, ghostEvery: number) =>
    list.flatMap((a, i) => [
      <span key={a.slug} className="font-display text-[clamp(3.5rem,11vw,10rem)] font-light uppercase leading-[0.95] tracking-[-0.05em]">{word(a.name, i % ghostEvery === 1)}</span>,
      <span key={`${a.slug}-d`} aria-hidden="true" className="text-3xl text-accent">✦</span>,
    ]);
  return (
    <section aria-labelledby="areas-marquee-h" className="overflow-hidden border-b border-border bg-background py-10 sm:py-14">
      <h2 id="areas-marquee-h" className="sr-only">Areas we list in</h2>
      <Marquee items={row(first, 2)} speed={70} />
      <Marquee items={row(second, 2)} speed={80} reverse className="mt-2" />
      <div className="mx-auto mt-8 flex max-w-[1400px] justify-end px-6 sm:px-8 lg:px-12">
        <Link href="/areas" className="inline-flex items-center gap-2 text-sm text-foreground underline-offset-4 hover:underline">
          Explore {areas.length} areas <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- numbers */

export function NumbersScene() {
  const { properties, hydrated } = useInventory();
  const count = (hydrated ? properties : seed).length;
  const items = [
    { v: count, label: "Listings in this demo catalogue" },
    { v: areas.length, label: "Areas covered" },
    { v: agents.length, label: "Named advisors" },
  ];
  return (
    <section className="scene-ink relative isolate overflow-hidden">
      <GhostWord text="Dhaka" tone="dark" outline drift={14} className="-bottom-[6vw] left-[-2%] text-[38vw] opacity-60" />
      <div className="relative mx-auto max-w-[1400px] px-6 py-28 sm:px-8 sm:py-36 lg:px-12">
        <p className="mb-14 flex items-center gap-4 text-[0.6875rem] uppercase tracking-[0.3em] text-white/50">
          <span aria-hidden="true" className="h-px w-10 bg-accent" /> The catalogue, counted
        </p>
        <ul className="grid gap-12 md:grid-cols-3 md:gap-8">
          {items.map((it) => (
            <li key={it.label}>
              <p className="font-display text-[clamp(6rem,17vw,14rem)] font-light leading-[0.82] tracking-[-0.07em]">
                <span className="text-gradient-white"><CountUp value={it.v} /></span>
              </p>
              <p className="mt-4 max-w-[16rem] border-t border-white/15 pt-4 text-xs uppercase tracking-[0.18em] text-white/50">{it.label}</p>
              
            </li>
          ))}
        </ul>
        <div className="mt-20 flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-md text-sm leading-relaxed text-white/45">
            These are the real counts of this demo’s records — nothing rounded up. Listings, people and prices are fictional.
          </p>
          <Link href="/properties" className="group inline-flex items-center gap-4 border border-white/25 px-6 py-4 text-xs uppercase tracking-[0.18em] text-white transition-colors hover:bg-white hover:text-[#0c0b0a]">
            <CharReveal text="Browse all" delay={0} stagger={0.02} />
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
