import { createAction } from "@reduxjs/toolkit";
import type { Lead, Viewing, BuyerBrief } from "@/types/inquiry";
import type { Property } from "@/types/property";

export interface PersistedState {
  v: number;
  crm?: { leads: Lead[]; viewings: Viewing[] };
  inventory?: { created: Property[]; overrides: Record<string, Partial<Property>>; archived: string[] };
  engagement?: { views: Record<string, number>; recentlyViewed: string[]; brief?: BuyerBrief; briefMatchIds?: string[] };
  favorites?: string[];
  compare?: string[];
}

/** Dispatched once on the client after mount with whatever localStorage held. */
export const hydrateAll = createAction<PersistedState | null>("store/hydrateAll");
/** Wipe demo data back to the generated seed. */
export const resetDemoData = createAction<{ now: number }>("store/resetDemoData");
