"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarX2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { ViewingStatusBadge } from "@/components/crm/badges";
import { ViewingPicker, type PickerValue } from "@/components/crm/viewing-picker";
import { useDataset } from "@/lib/crm/use-crm";
import { formatSlotLabel, slotToIso, toLocalDateKey } from "@/lib/crm/time";
import { agents } from "@/data/agents";
import { useAppDispatch } from "@/redux/hooks";
import { rescheduleViewing, setViewingStatus } from "@/redux/slices/crmSlice";
import { cn } from "@/lib/utils";
import type { Viewing } from "@/types/inquiry";

type Tab = "confirm" | "upcoming" | "past";

export default function ViewingsPage() {
  return (
    <HydrationGate>
      <Viewings />
    </HydrationGate>
  );
}

function Viewings() {
  const d = useDataset();
  const dispatch = useAppDispatch();
  const [tab, setTab] = React.useState<Tab>("confirm");
  const [resched, setResched] = React.useState<Viewing | null>(null);
  const [pick, setPick] = React.useState<PickerValue>({});
  const [agent, setAgent] = React.useState("all");

  const mine = d.viewings.filter((v) => agent === "all" || v.agentId === agent);
  const isFuture = (v: Viewing) => new Date(v.scheduledAt).getTime() >= d.now - 2 * 3_600_000;
  const lists: Record<Tab, Viewing[]> = {
    confirm: mine.filter((v) => v.status === "Pending"),
    upcoming: mine.filter((v) => v.status === "Confirmed" && isFuture(v)),
    past: mine.filter((v) => !isFuture(v) || ["Completed", "Cancelled", "Declined"].includes(v.status)).filter((v) => v.status !== "Pending" || !isFuture(v)),
  };
  const sortAsc = tab !== "past";
  const list = [...lists[tab]].sort((a, b) => (sortAsc ? 1 : -1) * (+new Date(a.scheduledAt) - +new Date(b.scheduledAt)));

  const groups = React.useMemo(() => {
    const m = new Map<string, Viewing[]>();
    for (const v of list) m.set(v.scheduledAt.slice(0, 10), [...(m.get(v.scheduledAt.slice(0, 10)) ?? []), v]);
    return [...m.entries()];
  }, [list]);

  const prop = (id: string) => d.allProperties.find((p) => p.id === id);
  const iso = () => new Date().toISOString();
  const todayKey = toLocalDateKey(new Date(d.now));
  const dayLabel = (key: string) =>
    key === todayKey ? "Today" : new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });

  function setStatus(v: Viewing, status: Viewing["status"], msg: string) {
    dispatch(setViewingStatus({ id: v.id, status, now: iso() }));
    toast.success(msg, { description: v.customerName });
  }

  function saveResched() {
    if (!resched || !pick.dateKey || !pick.slot) return;
    dispatch(rescheduleViewing({ id: resched.id, scheduledAt: slotToIso(pick.dateKey, pick.slot), now: iso() }));
    toast.success("Viewing rescheduled", { description: `${resched.customerName} · ${pick.dateKey} ${formatSlotLabel(pick.slot)}` });
    setResched(null);
    setPick({});
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "confirm", label: "To confirm" },
    { id: "upcoming", label: "Upcoming" },
    { id: "past", label: "History" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Viewings" title="Viewing schedule">
        <select aria-label="Advisor" className="h-10 rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3 text-sm" value={agent} onChange={(e) => setAgent(e.target.value)}>
          <option value="all">All advisors</option>
          {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </PageHeader>

      <div role="tablist" aria-label="Viewing views" className="flex gap-2">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("flex items-baseline gap-2 rounded-[var(--radius-sm)] border px-4 py-2 text-sm", tab === t.id ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground")}>
            {t.label}<span className="ledger-value text-xs opacity-70">{lists[t.id].length}</span>
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={CalendarX2} title={tab === "confirm" ? "Nothing waiting for a decision" : "No viewings here"} description="New requests from buyers appear here the moment they’re submitted." />
      ) : (
        groups.map(([key, items]) => (
          <section key={key} aria-label={dayLabel(key)}>
            <h2 className="ledger-label mb-2">{dayLabel(key)}</h2>
            <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border bg-surface">
              {items.map((v) => {
                const p = prop(v.propertyId);
                const a = agents.find((x) => x.id === v.agentId);
                const time = formatSlotLabel(v.scheduledAt.slice(11, 16));
                return (
                  <li key={v.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4">
                    <span className="ledger-value w-20 shrink-0 text-sm text-foreground">{time}</span>
                    <span className="min-w-0 flex-1 basis-56">
                      <span className="block text-sm font-medium text-foreground">{v.customerName}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p ? <Link href={`/properties/${p.slug}`} className="hover:text-accent-strong">{p.title}</Link> : v.propertyId} · {a?.name}
                      </span>
                    </span>
                    <ViewingStatusBadge status={v.status} />
                    <span className="flex flex-wrap gap-2">
                      {v.status === "Pending" && (
                        <>
                          <Button size="sm" onClick={() => setStatus(v, "Confirmed", "Viewing confirmed")}>Confirm</Button>
                          <Button size="sm" variant="outline" onClick={() => { setResched(v); setPick({}); }}>Reschedule</Button>
                          <Button size="sm" variant="ghost" onClick={() => setStatus(v, "Declined", "Request declined")}>Decline</Button>
                        </>
                      )}
                      {v.status === "Confirmed" && (
                        <>
                          {!isFuture(v) || v.scheduledAt.slice(0, 10) <= todayKey ? <Button size="sm" onClick={() => setStatus(v, "Completed", "Marked completed")}>Mark done</Button> : null}
                          <Button size="sm" variant="outline" onClick={() => { setResched(v); setPick({}); }}>Reschedule</Button>
                          <Button size="sm" variant="ghost" onClick={() => setStatus(v, "Cancelled", "Viewing cancelled")}>Cancel</Button>
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      <Dialog open={Boolean(resched)} onClose={() => setResched(null)} title="Reschedule viewing">
        {resched && (
          <div className="flex flex-col gap-4 p-5">
            <p className="text-sm text-muted-foreground">Move {resched.customerName}’s viewing. Taken slots are disabled.</p>
            <ViewingPicker agentId={resched.agentId} ignoreViewingId={resched.id} value={pick} onChange={setPick} />
            <Button onClick={saveResched} disabled={!pick.dateKey || !pick.slot}>Save new time</Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
