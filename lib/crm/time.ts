/** Small date helpers shared by seeds, analytics and UI. All local-time, no libraries. */
export const MS_HOUR = 3_600_000;
export const MS_DAY = 86_400_000;

export function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Local "YYYY-MM-DDTHH:mm:00" for a date key + "HH:mm" slot. */
export function slotToIso(dateKey: string, slot: string): string {
  return `${dateKey}T${slot}:00`;
}

export function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * MS_DAY);
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function formatSlotLabel(slot: string): string {
  const [h, m] = slot.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "42 min", "5 h 10 m", "2.3 days" */
export function formatDuration(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ${min % 60} m`;
  return `${(ms / MS_DAY).toFixed(1)} days`;
}

export function timeAgo(iso: string, now: number): string {
  const diff = now - new Date(iso).getTime();
  if (diff < MS_HOUR) return `${Math.max(1, Math.round(diff / 60_000))} min ago`;
  if (diff < MS_DAY) return `${Math.round(diff / MS_HOUR)} h ago`;
  return `${Math.round(diff / MS_DAY)} d ago`;
}
