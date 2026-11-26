import Link from "next/link";
import { AlarmClock, CalendarClock, CheckCircle2, MessageSquareWarning } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AttentionItem } from "@/lib/crm/analytics";

const icon = { unanswered: MessageSquareWarning, followup: AlarmClock, viewing: CalendarClock, hot: AlarmClock } as const;

export function AttentionList({ items, total }: { items: AttentionItem[]; total: number }) {
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="font-display text-base text-foreground">Needs attention now</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Leads waiting past their response target, due follow-ups and unconfirmed viewings.</p>
        </div>
        <span className="ledger-value text-sm text-foreground">{total}</span>
      </div>
      {items.length === 0 ? (
        <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-secondary" /> Nothing is slipping. Every open lead has been answered.
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {items.map((item) => {
            const Icon = icon[item.kind];
            const href = item.kind === "viewing" ? "/dashboard/viewings" : `/dashboard/leads?lead=${item.leadId}`;
            return (
              <li key={item.id}>
                <Link href={href} className="group flex items-start gap-3 py-3 outline-offset-2">
                  <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", item.severity === 2 ? "bg-danger/10 text-danger" : "bg-accent-soft text-accent-strong")}>
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground group-hover:text-accent-strong">{item.title}</span>
                    <span className="block text-xs text-muted-foreground">{item.detail}</span>
                  </span>
                  <span className="mt-1 text-xs text-accent-strong opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Open →</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
