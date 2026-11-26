"use client";

import Image from "next/image";
import Link from "next/link";
import * as React from "react";
import { Card } from "@/components/ui/card";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { agents } from "@/data/agents";
import { useDataset } from "@/lib/crm/use-crm";
import { advisorStats } from "@/lib/crm/analytics";
import { formatDuration } from "@/lib/crm/time";

export default function DashboardAdvisorsPage() {
  return (
    <HydrationGate>
      <Advisors />
    </HydrationGate>
  );
}

function Advisors() {
  const d = useDataset();
  const stats = React.useMemo(() => advisorStats(d, agents.map((a) => a.id)), [d]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Team" title="Advisors" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => {
          const s = stats.find((x) => x.agentId === agent.id)!;
          return (
            <Card key={agent.id} className="p-5">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-border bg-surface-muted">
                  <Image src={agent.photo} alt="" fill sizes="48px" className="object-cover" />
                </div>
                <div>
                  <Link href={`/agents/${agent.slug}`} className="font-display text-base text-foreground hover:text-accent-strong">{agent.name}</Link>
                  <p className="text-xs text-muted-foreground">{agent.position}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3 text-sm">
                <Stat k="Listings" v={s.listings} />
                <Stat k="Open leads" v={s.open} />
                <Stat k="Won" v={s.won} />
                <Stat k="Viewings" v={s.viewings} />
                <Stat k="Median reply" v={s.medianResponseMs !== null ? formatDuration(s.medianResponseMs) : "—"} />
                <Stat k="Past target" v={s.awaiting} danger={s.awaiting > 0} />
              </dl>
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">All figures are calculated from the lead and viewing records assigned to each advisor. Response target: hot leads 1 h, others 4 h.</p>
    </div>
  );
}

function Stat({ k, v, danger }: { k: string; v: string | number; danger?: boolean }) {
  return (
    <div>
      <dt className="ledger-label">{k}</dt>
      <dd className={`ledger-value mt-1 text-lg ${danger ? "text-danger" : "text-foreground"}`}>{v}</dd>
    </div>
  );
}
