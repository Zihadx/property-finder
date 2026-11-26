import type { RootState } from "./store";
import type { PersistedState } from "./actions";

/**
 * Versioned localStorage adapter. This is the ONE place that knows data lives
 * in the browser — a real backend replaces it (see docs/05-BACKEND-INTEGRATION.md).
 * Bump STORAGE_VERSION when the persisted shape changes; old data is dropped.
 */
export const STORAGE_KEY = "listeasy:demo-db";
export const STORAGE_VERSION = 3;

export function loadPersisted(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    return parsed && parsed.v === STORAGE_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export function snapshot(state: RootState): PersistedState {
  return {
    v: STORAGE_VERSION,
    crm: { leads: state.crm.leads, viewings: state.crm.viewings },
    inventory: state.inventory,
    engagement: state.engagement,
    favorites: state.favorites.propertyIds,
    compare: state.compare.propertyIds,
  };
}

export function savePersisted(state: RootState): boolean {
  try {
    const next = JSON.stringify(snapshot(state));
    if (window.localStorage.getItem(STORAGE_KEY) === next) return true; // avoids cross-tab write loops
    window.localStorage.setItem(STORAGE_KEY, next);
    return true;
  } catch {
    return false; // storage full / private mode — the app keeps working in memory
  }
}
