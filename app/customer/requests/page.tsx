"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, Inbox, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setViewingStatus } from "@/redux/slices/crmSlice";
import { useInventory } from "@/lib/inventory";
import { agents } from "@/data/agents";
import { formatSlotLabel } from "@/lib/crm/time";
import { cn } from "@/lib/utils";
import type { Lead, Viewing } from "@/types/inquiry";

const STEPS = ["Received", "Advisor replied", "Viewing arranged", "In discussion"] as const;
const stepIndex = (l: Lead) => (l.status === "New" ? 0 : l.status === "Contacted" ? 1 : l.status === "Viewing Scheduled" ? 2 : 3);

const viewingCopy: Record<Viewing["status"], { label: string; tone: string }> = {
  Pending: { label: "Awaiting advisor confirmation", tone: "text-accent-strong" },
  Confirmed: { label: "Confirmed", tone: "text-secondary" },
  Completed: { label: "Completed", tone: "text-muted-foreground" },
  Cancelled: { label: "Cancelled", tone: "text-muted-foreground" },
  Declined: { label: "Advisor couldn’t make this time — they’ll suggest another", tone: "text-danger" },
};

export default function MyRequestsPage() {
  const hydrated = useAppSelector((s) => s.crm.hydrated);
  const leads = useAppSelector((s) => s.crm.leads);
  const viewings = useAppSelector((s) => s.crm.viewings);
  const dispatch = useAppDispatch();
  const { all } = useInventory();

  if (!hydrated) return <Skeleton className="h-48" />;

  const myLeads = leads.filter((l) => l.mine);
  const myViewings = viewings.filter((v) => v.mine);

  if (myLeads.length === 0 && myViewings.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No requests yet"
        description="When you contact an advisor, book a viewing or share a buyer brief, you can follow its progress here."
        action={<div className="flex gap-3"><Button asChild><Link href="/match">Find my match</Link></Button><Button asChild variant="outline"><Link href="/properties">Browse properties</Link></Button></div>}
      />
    );
  }

  const title = (id?: string) => all.find((p) => p.id === id)?.title ?? "General request";

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="req-h">
        <h2 id="req-h" className="font-display text-xl text-foreground">Your inquiries</h2>
        <ul className="mt-4 flex flex-col gap-4">
          {myLeads.map((l) => {
            const agent = agents.find((a) => a.id === l.agentId);
            const closed = l.status === "Won" || l.status === "Lost";
            const idx = stepIndex(l);
            return (
              <li key={l.id} className="border border-border bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{title(l.propertyId)}</p>
                    <p className="text-xs text-muted-foreground">Ref <span className="ledger-value">{l.id.replace("inq-", "").toUpperCase()}</span> · {l.source === "Buyer Match" ? "Buyer brief" : "Inquiry"} · {new Date(l.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
                  </div>
                  {agent && (
                    <a href={`tel:${agent.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-sm text-accent-strong hover:underline"><Phone className="h-3.5 w-3.5" />{agent.name}</a>
                  )}
                </div>
                {closed ? (
                  <p className="mt-4 text-sm text-muted-foreground">This request is closed.</p>
                ) : (
                  <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Progress">
                    {STEPS.map((s, i) => (
                      <li key={s} aria-current={i === idx ? "step" : undefined} className={cn("border-t-2 pt-2 text-xs", i <= idx ? "border-accent text-foreground" : "border-border text-muted-foreground")}>{s}</li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {myViewings.length > 0 && (
        <section aria-labelledby="view-h">
          <h2 id="view-h" className="font-display text-xl text-foreground">Your viewings</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {[...myViewings].sort((a, b) => +new Date(b.scheduledAt) - +new Date(a.scheduledAt)).map((v) => {
              const copy = viewingCopy[v.status];
              const agent = agents.find((a) => a.id === v.agentId);
              const active = v.status === "Pending" || v.status === "Confirmed";
              return (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-4 border border-border bg-surface p-5">
                  <div className="flex items-start gap-3">
                    <CalendarClock className="mt-0.5 h-5 w-5 text-accent-strong" strokeWidth={1.5} />
                    <div>
                      <p className="font-medium text-foreground">{title(v.propertyId)}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(v.scheduledAt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · {formatSlotLabel(v.scheduledAt.slice(11, 16))} · with {agent?.name}
                      </p>
                      <p className={cn("mt-1 text-xs font-medium", copy.tone)}>{copy.label}</p>
                    </div>
                  </div>
                  {active && (
                    <Button size="sm" variant="outline" onClick={() => { dispatch(setViewingStatus({ id: v.id, status: "Cancelled", now: new Date().toISOString() })); toast.success("Viewing cancelled", { description: "The slot has been released." }); }}>Cancel viewing</Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <p className="text-xs text-muted-foreground">Demo: requests live in this browser and are shared with the advisor desk in the same browser. A connected backend would deliver them to your advisor’s phone.</p>
    </div>
  );
}
