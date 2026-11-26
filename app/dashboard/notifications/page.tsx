"use client";

import * as React from "react";
import Link from "next/link";
import { Activity as ActivityIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { AttentionList } from "@/components/dashboard/attention-list";
import { useDataset } from "@/lib/crm/use-crm";
import { attentionQueue } from "@/lib/crm/analytics";
import { formatDateTime } from "@/lib/crm/time";

export default function ActivityPage() {
  return (
    <HydrationGate>
      <Activity />
    </HydrationGate>
  );
}

function Activity() {
  const d = useDataset();
  const queue = React.useMemo(() => attentionQueue(d, 999), [d]);
  const feed = React.useMemo(
    () =>
      d.leads
        .flatMap((l) => l.activity.map((a) => ({ ...a, leadId: l.id, name: l.customerName })))
        .sort((a, b) => +new Date(b.at) - +new Date(a.at))
        .slice(0, 40),
    [d.leads],
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Activity" title="What’s happening" />
      <AttentionList items={queue.slice(0, 10)} total={queue.length} />
      <Card className="p-5">
        <p className="font-display text-base text-foreground">Recent activity</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Every status change, note and booking is logged on the lead and shown here.</p>
        {feed.length === 0 ? (
          <EmptyState icon={ActivityIcon} title="No activity yet" className="mt-4" />
        ) : (
          <ol className="mt-4 divide-y divide-border">
            {feed.map((a) => (
              <li key={a.id}>
                <Link href={`/dashboard/leads?lead=${a.leadId}`} className="flex items-baseline justify-between gap-4 py-2.5 text-sm hover:bg-surface-muted/50">
                  <span><span className="font-medium text-foreground">{a.name}</span> <span className="text-muted-foreground">· {a.text}</span></span>
                  <span className="shrink-0 text-xs text-caption-foreground">{formatDateTime(a.at)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
