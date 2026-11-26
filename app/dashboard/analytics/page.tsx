"use client";

import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ChartContainer } from "@/components/dashboard/chart-container";
import { Funnel } from "@/components/dashboard/funnel";
import { ResponseChart } from "@/components/dashboard/charts/response-chart";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { useDataset } from "@/lib/crm/use-crm";
import { areaDemand, funnel, inventoryFindings, overview, responseBuckets, sourceQuality } from "@/lib/crm/analytics";
import { formatDuration, MS_DAY } from "@/lib/crm/time";
import { formatBDT } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function IntelligencePage() {
  return (
    <HydrationGate>
      <title>Intelligence | ListEasy BD Desk</title>
      <Intelligence />
    </HydrationGate>
  );
}

const kindLabel = { hot: "Demand", overpriced: "Pricing", quiet: "Conversion", presentation: "Presentation" } as const;
const kindClass = {
  hot: "bg-secondary text-secondary-foreground",
  overpriced: "bg-warning text-warning-foreground",
  quiet: "bg-accent-soft text-accent-strong",
  presentation: "bg-surface-muted text-foreground",
} as const;

function Intelligence() {
  const d = useDataset();
  const o = React.useMemo(() => overview(d), [d]);
  const stages = React.useMemo(() => funnel(d), [d]);
  const buckets = React.useMemo(() => responseBuckets(d), [d]);
  const sources = React.useMemo(() => sourceQuality(d), [d]);
  const areas = React.useMemo(() => areaDemand(d), [d]);
  const findings = React.useMemo(() => inventoryFindings(d), [d]);

  const topSource = [...sources].filter((s) => s.leads >= 5).sort((a, b) => b.viewingPct - a.viewingPct)[0];
  const volumeSource = sources[0];
  const hotArea = areas.find((a) => a.leads >= 3);
  const slowShare = buckets[3].count + buckets[4].count;
  const tracked = buckets.reduce((s, b) => s + b.count, 0);

  const cutoff = d.now - 30 * MS_DAY;
  const engagement = React.useMemo(
    () =>
      [...d.properties]
        .map((p) => ({ p, leads30: d.leads.filter((l) => l.propertyId === p.id && +new Date(l.createdAt) >= cutoff).length }))
        .sort((a, b) => b.p.views - a.p.views)
        .slice(0, 6),
    [d, cutoff],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Intelligence" title="Where the business is leaking — and gaining" />

      <Card className="border-accent/30 bg-accent-soft/40 p-5">
        <p className="font-display text-base text-foreground">Read this first</p>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
          {tracked > 0 && (
            <li>
              <strong className="font-medium text-foreground">{slowShare} of {tracked} leads</strong> took longer than 24 hours to get a reply or are still waiting. {o.breachedCount} open lead{o.breachedCount === 1 ? " is" : "s are"} past target right now.
            </li>
          )}
          {topSource && volumeSource && (
            <li>
              <strong className="font-medium text-foreground">{topSource.source}</strong> turns the largest share of its leads into viewings ({topSource.viewingPct}%){topSource.source !== volumeSource.source ? `, while ${volumeSource.source} brings the most volume (${volumeSource.leads} leads, ${volumeSource.viewingPct}% to viewing)` : ""}.
            </li>
          )}
          {hotArea && (
            <li>
              <strong className="font-medium text-foreground">{hotArea.area}</strong> has {hotArea.leadsPerListing} leads per available listing over 45 days — the tightest supply against demand.
            </li>
          )}
          <li>Calculated from {d.leads.length} lead records and {d.viewings.length} viewings. No estimates, no extrapolation.</li>
        </ul>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartContainer title="Funnel" description="Real counts. Where do leads drop off?">
          <Funnel stages={stages} />
        </ChartContainer>
        <ChartContainer title="Time to first reply" description="Faster replies keep buyers warm. Red = past a day or still waiting.">
          <ResponseChart data={buckets} />
        </ChartContainer>
      </div>

      <Card className="p-5">
        <p className="font-display text-base text-foreground">Lead source quality</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Volume is vanity; what matters is which channel produces buyers who book viewings.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <caption className="sr-only">Lead source quality</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-caption-foreground">
                {["Source", "Leads", "Warm + hot", "Viewing booked", "Won", "Median reply"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.source} className="border-b border-border last:border-0">
                  <th scope="row" className="py-3 pr-4 text-left font-medium text-foreground">{s.source}</th>
                  <td className="ledger-value py-3 pr-4">{s.leads}</td>
                  <td className="ledger-value py-3 pr-4">{s.qualifiedPct}%</td>
                  <td className="ledger-value py-3 pr-4">{s.viewingPct}%</td>
                  <td className="ledger-value py-3 pr-4">{s.won}</td>
                  <td className="ledger-value py-3 pr-4">{s.medianResponseMs !== null ? formatDuration(s.medianResponseMs) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <p className="font-display text-base text-foreground">Demand vs. supply by area</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Leads in the last 45 days per available listing. High = under-supplied; zero = nothing is landing.</p>
        <ul className="mt-4 flex flex-col gap-3">
          {areas.slice(0, 8).map((a) => {
            const max = Math.max(1, areas[0].leadsPerListing);
            return (
              <li key={a.slug}>
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <Link href={`/areas/${a.slug}`} className="text-foreground hover:text-accent-strong">{a.area}</Link>
                  <span className="ledger-value text-xs text-muted-foreground">
                    {a.leads} leads · {a.listings} listing{a.listings === 1 ? "" : "s"} · <span className="text-foreground">{a.leadsPerListing}/listing</span>
                    {a.medianPsf ? ` · ৳${Math.round(a.medianPsf).toLocaleString("en-BD")}/sqft` : ""}
                  </span>
                </div>
                <div className="h-2 bg-surface-muted"><div className="h-full bg-accent" style={{ width: `${(a.leadsPerListing / max) * 100}%` }} /></div>
              </li>
            );
          })}
        </ul>
      </Card>

      <section aria-labelledby="inv-h">
        <h2 id="inv-h" className="font-display text-xl text-foreground">Inventory insights</h2>
        <p className="mt-1 text-sm text-muted-foreground">Each finding names the listing, the evidence and the next action.</p>
        {findings.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No listing stands out right now.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {findings.slice(0, 8).map((f) => {
              const p = d.allProperties.find((x) => x.id === f.propertyId);
              return (
                <li key={`${f.kind}-${f.propertyId}`}>
                  <Card className="h-full p-5">
                    <span className={cn("inline-block rounded-[var(--radius-sm)] px-2 py-1 text-[0.6875rem] font-medium uppercase tracking-wide", kindClass[f.kind])}>{kindLabel[f.kind]}</span>
                    <p className="mt-3 text-sm font-medium text-foreground">{f.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{f.detail}</p>
                    <p className="mt-3 text-sm text-foreground">→ {f.action}</p>
                    {p && (
                      <div className="mt-4 flex gap-4 text-xs">
                        <Link href={`/dashboard/properties/${p.id}/edit`} className="text-accent-strong hover:underline">Edit listing</Link>
                        <Link href={`/properties/${p.slug}`} className="text-accent-strong hover:underline">View public page</Link>
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Card className="p-5">
        <p className="font-display text-base text-foreground">Attention vs. action</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Most-viewed listings and how many inquiries they produced in 30 days.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <caption className="sr-only">Views versus inquiries</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-caption-foreground">
                {["Listing", "Asking", "Views", "Inquiries · 30 d", "Inquiry rate"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {engagement.map(({ p, leads30 }) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <th scope="row" className="max-w-[16rem] truncate py-3 pr-4 text-left font-medium"><Link href={`/properties/${p.slug}`} className="hover:text-accent-strong">{p.title}</Link></th>
                  <td className="ledger-value py-3 pr-4">{formatBDT(p.price)}</td>
                  <td className="ledger-value py-3 pr-4">{p.views}</td>
                  <td className="ledger-value py-3 pr-4">{leads30}</td>
                  <td className="ledger-value py-3 pr-4">{p.views ? ((leads30 / p.views) * 100).toFixed(1) : "0.0"}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-caption-foreground">Views = demo baseline plus visits recorded in this browser. Inquiry rate = 30-day inquiries ÷ total views, a rough comparison between listings, not a conversion rate.</p>
      </Card>
    </div>
  );
}
