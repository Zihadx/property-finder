"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Inbox, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { LeadStatusBadge, PriorityBadge, SlaBadge, TierScore } from "@/components/crm/badges";
import { LeadSheet } from "@/components/crm/lead-sheet";
import { LogLeadDialog } from "@/components/crm/log-lead-dialog";
import { useDataset } from "@/lib/crm/use-crm";
import { withScores } from "@/lib/crm/analytics";
import { formatShortDate, timeAgo } from "@/lib/crm/time";
import { agents } from "@/data/agents";
import { cn } from "@/lib/utils";
import { LEAD_STATUSES, type LeadSource } from "@/types/inquiry";

const SOURCES: LeadSource[] = ["Facebook", "WhatsApp", "Website", "Referral", "Walk-in", "Buyer Match"];
const selectClass = "h-10 rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export default function DashboardLeadsPage() {
  return (
    <HydrationGate>
      <Suspense fallback={null}>
        <LeadDesk />
      </Suspense>
    </HydrationGate>
  );
}

function LeadDesk() {
  const d = useDataset();
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("lead");
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<string>("all");
  const [tier, setTier] = React.useState("all");
  const [source, setSource] = React.useState("all");
  const [agent, setAgent] = React.useState("all");
  const [onlyLate, setOnlyLate] = React.useState(false);
  const [sort, setSort] = React.useState<"urgency" | "newest" | "score">("urgency");
  const [logOpen, setLogOpen] = React.useState(false);

  const scored = React.useMemo(() => withScores(d), [d]);
  const counts = React.useMemo(() => {
    const c: Record<string, number> = { all: scored.length };
    for (const s of LEAD_STATUSES) c[s] = scored.filter((x) => x.lead.status === s).length;
    return c;
  }, [scored]);
  const title = (id?: string) => d.allProperties.find((p) => p.id === id)?.title ?? "General enquiry";

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = scored.filter((x) => {
      if (status !== "all" && x.lead.status !== status) return false;
      if (tier !== "all" && x.tier !== tier) return false;
      if (source !== "all" && x.lead.source !== source) return false;
      if (agent !== "all" && x.lead.agentId !== agent) return false;
      if (onlyLate && !(x.sla.state === "breached" && !x.lead.firstResponseAt)) return false;
      if (needle && !`${x.lead.customerName} ${x.lead.customerPhone} ${title(x.lead.propertyId)}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const urgency = (x: (typeof scored)[number]) => {
      const closed = x.lead.status === "Won" || x.lead.status === "Lost";
      return closed ? -1 : (!x.lead.firstResponseAt && x.sla.state === "breached" ? 1000 : 0) + x.score;
    };
    return filtered.sort((a, b) =>
      sort === "newest" ? +new Date(b.lead.createdAt) - +new Date(a.lead.createdAt) : sort === "score" ? b.score - a.score : urgency(b) - urgency(a),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scored, q, status, tier, source, agent, onlyLate, sort, d.allProperties]);

  const open = (id: string | null) => router.replace(id ? `/dashboard/leads?lead=${id}` : "/dashboard/leads", { scroll: false });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Lead desk" title="Leads">
        <Button size="sm" onClick={() => setLogOpen(true)}><Plus className="h-4 w-4" /> Log a lead</Button>
      </PageHeader>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Pipeline filter">
        {["all", ...LEAD_STATUSES].map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={status === s}
            onClick={() => setStatus(s)}
            className={cn(
              "flex shrink-0 items-baseline gap-2 rounded-[var(--radius-sm)] border px-3.5 py-2 text-sm transition-colors",
              status === s ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground",
            )}
          >
            {s === "all" ? "All" : s}
            <span className="ledger-value text-xs opacity-70">{counts[s]}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor="lead-search" className="sr-only">Search leads</label>
          <Input id="lead-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or listing" className="h-10 pl-9" />
        </div>
        <select aria-label="Tier" className={selectClass} value={tier} onChange={(e) => setTier(e.target.value)}>
          <option value="all">Any tier</option><option>Hot</option><option>Warm</option><option>Cold</option>
        </select>
        <select aria-label="Source" className={selectClass} value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="all">Any source</option>{SOURCES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Advisor" className={selectClass} value={agent} onChange={(e) => setAgent(e.target.value)}>
          <option value="all">All advisors</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select aria-label="Sort" className={selectClass} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="urgency">Most urgent</option><option value="newest">Newest</option><option value="score">Highest score</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyLate} onChange={(e) => setOnlyLate(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          Past response target
        </label>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Inbox} title="No leads match" description="Try clearing a filter, or log a lead that came in by phone or walk-in." action={<Button variant="outline" size="sm" onClick={() => { setQ(""); setStatus("all"); setTier("all"); setSource("all"); setAgent("all"); setOnlyLate(false); }}>Clear filters</Button>} />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-[var(--radius-md)] border border-border bg-surface lg:block">
            <table className="w-full min-w-[960px] border-collapse text-sm">
              <caption className="sr-only">Leads, most urgent first</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-caption-foreground">
                  {["Buyer", "Listing", "Score", "Stage", "Response", "Priority", "Source", "Received"].map((h) => <th key={h} scope="col" className="p-3 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ lead, tier: t, score, sla }) => (
                  <tr key={lead.id} className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-muted/50" onClick={() => open(lead.id)}>
                    <td className="p-3">
                      <button className="text-left font-medium text-foreground hover:text-accent-strong focus-visible:underline" onClick={(e) => { e.stopPropagation(); open(lead.id); }}>{lead.customerName}</button>
                      <p className="ledger-value text-xs text-muted-foreground">{lead.customerPhone}</p>
                    </td>
                    <td className="max-w-[16rem] truncate p-3 text-muted-foreground">{title(lead.propertyId)}</td>
                    <td className="p-3"><TierScore tier={t} score={score} /></td>
                    <td className="p-3"><LeadStatusBadge status={lead.status} /></td>
                    <td className="p-3"><SlaBadge sla={sla} /></td>
                    <td className="p-3"><PriorityBadge priority={lead.priority} /></td>
                    <td className="p-3 text-muted-foreground">{lead.source}</td>
                    <td className="p-3 text-muted-foreground">{formatShortDate(lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map(({ lead, tier: t, score, sla }) => (
              <li key={lead.id}>
                <button onClick={() => open(lead.id)} className="w-full rounded-[var(--radius-md)] border border-border bg-surface p-4 text-left">
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="block text-sm font-medium text-foreground">{lead.customerName}</span>
                      <span className="ledger-value block text-xs text-muted-foreground">{lead.customerPhone}</span>
                    </span>
                    <TierScore tier={t} score={score} />
                  </span>
                  <span className="mt-2 block text-sm text-muted-foreground">{title(lead.propertyId)}</span>
                  <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <LeadStatusBadge status={lead.status} />
                    <SlaBadge sla={sla} />
                    <span className="ml-auto">{timeAgo(lead.createdAt, d.now)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="text-xs text-muted-foreground">{rows.length} of {scored.length} leads · Response target: hot leads 1 h, all others 4 h.</p>
      <LeadSheet leadId={openId} onClose={() => open(null)} />
      <LogLeadDialog open={logOpen} onClose={() => setLogOpen(false)} onCreated={(id) => open(id)} />
    </div>
  );
}
