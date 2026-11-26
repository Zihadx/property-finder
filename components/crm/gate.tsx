"use client";

import * as React from "react";
import { useAppSelector } from "@/redux/hooks";
import { Skeleton } from "@/components/ui/skeleton";

/** Renders children only after the browser store has hydrated (no SSR/client mismatch). */
export function HydrationGate({ children }: { children: React.ReactNode }) {
  const hydrated = useAppSelector((s) => s.crm.hydrated);
  if (!hydrated) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }
  return <>{children}</>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="ledger-label mb-2">{eyebrow}</p>
        <h1 className="font-display text-2xl text-foreground sm:text-3xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}
