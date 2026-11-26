import { VIEWING_SLOTS, type Viewing } from "@/types/inquiry";
import { MS_DAY, slotToIso, startOfDay, toLocalDateKey } from "./time";

const ACTIVE = new Set(["Pending", "Confirmed"]);

/** Is this advisor already committed at that exact slot? */
export function isSlotTaken(viewings: Viewing[], agentId: string, iso: string, ignoreId?: string): boolean {
  return viewings.some((v) => v.id !== ignoreId && v.agentId === agentId && ACTIVE.has(v.status) && v.scheduledAt === iso);
}

/** Bookable days: tomorrow-onward window (plus today for slots still ahead). Fridays are advisor off-days. */
export function bookableDays(now: number, count = 14): { key: string; date: Date; closed: boolean }[] {
  const base = startOfDay(new Date(now));
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(base.getTime() + i * MS_DAY);
    return { key: toLocalDateKey(date), date, closed: date.getDay() === 5 };
  });
}

export function slotsFor(dateKey: string, agentId: string, viewings: Viewing[], now: number, ignoreId?: string) {
  return VIEWING_SLOTS.map((slot) => {
    const iso = slotToIso(dateKey, slot);
    const past = new Date(iso).getTime() <= now + 60 * 60 * 1000; // need at least 1 h notice
    return { slot, iso, disabled: past || isSlotTaken(viewings, agentId, iso, ignoreId), reason: past ? "past" : isSlotTaken(viewings, agentId, iso, ignoreId) ? "taken" : null };
  });
}
