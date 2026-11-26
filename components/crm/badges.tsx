import { Badge } from "@/components/ui/badge";
import type { LeadPriority, LeadStatus, ViewingStatus } from "@/types/inquiry";
import type { LeadTier, SlaInfo } from "@/lib/crm/scoring";
import { formatDuration } from "@/lib/crm/time";

export const leadStatusVariant: Record<LeadStatus, "warning" | "accent" | "success" | "neutral" | "outline" | "danger"> = {
  New: "warning",
  Contacted: "accent",
  "Viewing Scheduled": "success",
  Negotiating: "success",
  Won: "success",
  Lost: "neutral",
};

export const viewingStatusVariant: Record<ViewingStatus, "warning" | "success" | "neutral" | "danger"> = {
  Pending: "warning",
  Confirmed: "success",
  Completed: "neutral",
  Cancelled: "danger",
  Declined: "danger",
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return <Badge variant={leadStatusVariant[status]}>{status}</Badge>;
}

export function ViewingStatusBadge({ status }: { status: ViewingStatus }) {
  return <Badge variant={viewingStatusVariant[status]}>{status}</Badge>;
}

export function PriorityBadge({ priority }: { priority: LeadPriority }) {
  return <Badge variant={priority === "High" ? "danger" : priority === "Medium" ? "warning" : "neutral"}>{priority}</Badge>;
}

const tierClass: Record<LeadTier, string> = {
  Hot: "border-danger/40 bg-danger/10 text-danger",
  Warm: "border-accent/50 bg-accent-soft text-accent-strong",
  Cold: "border-border-strong bg-surface-muted text-muted-foreground",
};

export function TierScore({ tier, score }: { tier: LeadTier; score: number }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 py-1 text-[0.6875rem] font-medium uppercase tracking-wide ${tierClass[tier]}`} title={`Qualification score ${score}/100`}>
      {tier}
      <span className="ledger-value text-[0.75rem] normal-case tracking-normal">{score}</span>
    </span>
  );
}

export function SlaBadge({ sla }: { sla: SlaInfo }) {
  if (sla.state === "not-applicable") return <span className="text-xs text-muted-foreground">—</span>;
  const base = "inline-flex items-center gap-1.5 text-xs";
  if (sla.state === "met")
    return <span className={`${base} text-secondary`}><Dot c="bg-secondary" />Replied in {formatDuration(sla.elapsedMs)}</span>;
  if (sla.state === "within")
    return <span className={`${base} text-muted-foreground`}><Dot c="bg-accent" />Waiting {formatDuration(sla.elapsedMs)}</span>;
  return (
    <span className={`${base} text-danger`}>
      <Dot c="bg-danger" />
      {sla.elapsedMs > 0 ? `${formatDuration(sla.elapsedMs)} ` : ""}
      {sla.elapsedMs ? "· past SLA" : "Past SLA"}
    </span>
  );
}

function Dot({ c }: { c: string }) {
  return <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${c}`} />;
}
