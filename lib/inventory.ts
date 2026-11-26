"use client";

import * as React from "react";
import { properties as seedProperties } from "@/data/properties";
import { useAppSelector } from "@/redux/hooks";
import type { Property } from "@/types/property";

/**
 * Inventory = seed catalogue + agency edits (overrides) + newly created
 * listings − archived, with browser-recorded views added on top.
 * Public pages and the dashboard both read through this, so a price or
 * status change made in the dashboard is what buyers see.
 */
export function useInventory() {
  const inv = useAppSelector((s) => s.inventory);
  const views = useAppSelector((s) => s.engagement.views);
  const hydrated = useAppSelector((s) => s.crm.hydrated);

  return React.useMemo(() => {
    const withViews = (p: Property): Property => ({ ...p, views: p.views + (views[p.id] ?? 0) });
    const merged = [
      ...inv.created,
      ...seedProperties.map((p) => ({ ...p, ...(inv.overrides[p.id] ?? {}) })),
    ].map(withViews);
    const archived = new Set(inv.archived);
    const active = merged.filter((p) => !archived.has(p.id));
    return {
      hydrated,
      /** Everything including archived (dashboard). */
      all: merged,
      /** Public catalogue. */
      properties: active,
      archivedIds: archived,
      byId: (id: string) => merged.find((p) => p.id === id),
      bySlug: (slug: string) => active.find((p) => p.slug === slug),
    };
  }, [inv, views, hydrated]);
}

/** Returns the live (edited) version of a seed property; the seed itself until hydrated. */
export function useLiveProperty(seed: Property): Property {
  const override = useAppSelector((s) => s.inventory.overrides[seed.id]);
  return React.useMemo(() => (override ? { ...seed, ...override } : seed), [seed, override]);
}
