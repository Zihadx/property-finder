import { cn } from "@/lib/utils";

/**
 * Honest funnel: bar widths are the REAL counts relative to the first stage,
 * and each step shows its conversion from the previous one. No scaling tricks.
 */
export function Funnel({ stages }: { stages: { stage: string; value: number; ofPreviousPct: number; ofTotalPct: number }[] }) {
  const max = Math.max(1, stages[0]?.value ?? 1);
  return (
    <ol className="flex flex-col gap-3" aria-label="Lead funnel">
      {stages.map((s, i) => (
        <li key={s.stage}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span className="text-foreground">{s.stage}</span>
            <span className="ledger-value text-foreground">
              {s.value}
              {i > 0 && <span className="ml-2 text-xs text-muted-foreground">{s.ofPreviousPct}% of previous</span>}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-[var(--radius-sm)] bg-surface-muted">
            <div
              className={cn("h-full transition-[width] duration-700", i === stages.length - 1 ? "bg-secondary" : "bg-accent")}
              style={{ width: `${Math.max(2, (s.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
