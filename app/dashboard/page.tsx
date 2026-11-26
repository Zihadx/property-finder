"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, Gauge, MessagesSquare, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ChartContainer } from "@/components/dashboard/chart-container";
import { LeadTrendChart } from "@/components/dashboard/charts/lead-trend-chart";
import { StatusDonutChart } from "@/components/dashboard/charts/status-donut-chart";
import { AttentionList } from "@/components/dashboard/attention-list";
import { Funnel } from "@/components/dashboard/funnel";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { LeadStatusBadge, TierScore } from "@/components/crm/badges";
import { useDataset } from "@/lib/crm/use-crm";
import { attentionQueue, dailyTrend, funnel, listingStatusBreakdown, overview, withScores } from "@/lib/crm/analytics";
import { formatDuration, timeAgo } from "@/lib/crm/time";
import { formatBDT } from "@/lib/utils";
import { useAppDispatch } from "@/redux/hooks";
import { resetDemoData } from "@/redux/actions";

export default function DashboardOverviewPage() {
  return (
    <HydrationGate>
      <Overview />
    </HydrationGate>
  );
}

function Overview() {
  const d = useDataset();
  const dispatch = useAppDispatch();
  const o = React.useMemo(() => overview(d), [d]);
  const queue = React.useMemo(() => attentionQueue(d, 6), [d]);
  const queueTotal = React.useMemo(() => attentionQueue(d, 999).length, [d]);
  const trend = React.useMemo(() => dailyTrend(d, 30), [d]);
  const stages = React.useMemo(() => funnel(d), [d]);
  const status = React.useMemo(() => listingStatusBreakdown(d.properties), [d.properties]);
  const recent = React.useMemo(() => withScores(d).slice(0, 5), [d]);
  const propTitle = (id?: string) => d.properties.find((p) => p.id === id)?.title ?? "General enquiry";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Agency desk" title="Today at a glance">
        <p className="text-xs text-muted-foreground">
          {new Date(d.now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="New leads · 7 days" value={o.newLeads7d} icon={MessagesSquare} trend={o.leadsChangePct} />
        <KpiCard
          label="Median first response"
          value={o.medianResponseMs !== null ? formatDuration(o.medianResponseMs) : "—"}
          icon={Gauge}
        />
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <p className="ledger-label">Waiting past target</p>
            <ShieldAlert className="h-4 w-4 text-caption-foreground" strokeWidth={1.5} />
          </div>
          <p className={`ledger-value mt-3 text-3xl ${o.breachedCount > 0 ? "text-danger" : "text-foreground"}`}>{o.breachedCount}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {o.slaMetPct !== null ? `${o.slaMetPct}% of recent replies met target` : "No replies yet"} · Hot 1 h, others 4 h
          </p>
        </Card>
        <KpiCard label="Upcoming viewings" value={o.upcomingViewings} icon={CalendarClock} trendLabel="" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AttentionList items={queue} total={queueTotal} />
        </div>
        <Card className="p-5">
          <p className="font-display text-base text-foreground">Pipeline</p>
          <p className="ledger-value mt-3 text-3xl text-foreground">{formatBDT(o.pipelineValue)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Asking value of {o.negotiatingCount} listing{o.negotiatingCount === 1 ? "" : "s"} under negotiation (sale only).
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
            <div>
              <dt className="ledger-label">Open leads</dt>
              <dd className="ledger-value mt-1 text-lg">{o.openLeads}</dd>
            </div>
            <div>
              <dt className="ledger-label">Warm + hot · 30 d</dt>
              <dd className="ledger-value mt-1 text-lg">{o.qualifiedSharePct ?? "—"}%</dd>
            </div>
            <div>
              <dt className="ledger-label">Available listings</dt>
              <dd className="ledger-value mt-1 text-lg">{o.available}</dd>
            </div>
            <div>
              <dt className="ledger-label">Viewings to confirm</dt>
              <dd className="ledger-value mt-1 text-lg">{o.pendingViewings}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartContainer title="Lead flow" description="New leads per day, last 30 days — with how many were warm or hot on arrival">
            <LeadTrendChart data={trend} />
          </ChartContainer>
        </div>
        <ChartContainer title="Where leads end up" description="Real counts across all leads in the system">
          <Funnel stages={stages} />
        </ChartContainer>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="font-display text-base text-foreground">Latest leads</p>
            <Link href="/dashboard/leads" className="text-xs text-accent-strong hover:underline">View all →</Link>
          </div>
          <ul className="mt-3 divide-y divide-border">
            {recent.map(({ lead, tier, score }) => (
              <li key={lead.id}>
                <Link href={`/dashboard/leads?lead=${lead.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-surface-muted/50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{lead.customerName}</span>
                    <span className="block truncate text-xs text-muted-foreground">{propTitle(lead.propertyId)} · {lead.source}</span>
                  </span>
                  <TierScore tier={tier} score={score} />
                  <LeadStatusBadge status={lead.status} />
                  <span className="w-16 text-right text-xs text-muted-foreground">{timeAgo(lead.createdAt, d.now)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <ChartContainer title="Listing status" description={`${d.properties.length} active listings`}>
          <StatusDonutChart data={status} />
        </ChartContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-dashed border-border-strong px-4 py-3 text-xs text-muted-foreground">
        <span>Demo environment: people, leads and listings are fictional and stored only in this browser.</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            dispatch(resetDemoData({ now: Date.now() }));
            toast.success("Demo data reset", { description: "Leads, viewings and inventory edits are back to the seed." });
          }}
        >
          Reset demo data
        </Button>
      </div>
    </div>
  );
}
