"use client";

import * as React from "react";
import { useInventory } from "@/lib/inventory";
import { useAppSelector } from "@/redux/hooks";
import type { Dataset } from "./analytics";

/** Ticks once a minute so “waiting 3 h” style numbers stay honest without re-rendering constantly. */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useDataset(): Dataset & { hydrated: boolean; allProperties: ReturnType<typeof useInventory>["all"] } {
  const leads = useAppSelector((s) => s.crm.leads);
  const viewings = useAppSelector((s) => s.crm.viewings);
  const { properties, all, hydrated } = useInventory();
  const now = useNow();
  return React.useMemo(() => ({ leads, viewings, properties, allProperties: all, now, hydrated }), [leads, viewings, properties, all, now, hydrated]);
}
