import type { Lead, LeadSource, Viewing } from "@/types/inquiry";
import type { Property } from "@/types/property";
import { categoryOf } from "./matching";
import { listingCompleteness } from "./trust";
import { scoreLead, slaFor } from "./scoring";
import { MS_DAY, MS_HOUR, startOfDay, toLocalDateKey } from "./time";

export interface Dataset {
  leads: Lead[];
  viewings: Viewing[];
  properties: Property[]; // active catalogue
  now: number;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const t = (iso: string) => new Date(iso).getTime();
const inWindow = (iso: string, from: number, to: number) => t(iso) >= from && t(iso) < to;

export function withScores(d: Dataset) {
  return d.leads.map((lead) => {
    const s = scoreLead(lead, d.viewings);
    return { lead, ...s, sla: slaFor(lead, s.tier, d.now) };
  });
}

/* ---------------------------------------------------------------- overview */

export function overview(d: Dataset) {
  const scored = withScores(d);
  const wk = 7 * MS_DAY;
  const thisWeek = d.leads.filter((l) => inWindow(l.createdAt, d.now - wk, d.now + 1)).length;
  const lastWeek = d.leads.filter((l) => inWindow(l.createdAt, d.now - 2 * wk, d.now - wk)).length;
  const change = lastWeek === 0 ? (thisWeek > 0 ? 100 : 0) : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const last30 = scored.filter((x) => inWindow(x.lead.createdAt, d.now - 30 * MS_DAY, d.now + 1));
  const responded = last30.filter((x) => x.lead.firstResponseAt);
  const respTimes = responded.map((x) => t(x.lead.firstResponseAt!) - t(x.lead.createdAt));
  const slaMet = responded.filter((x) => x.sla.state === "met").length;
  const open = scored.filter((x) => x.lead.status !== "Won" && x.lead.status !== "Lost");
  const breached = open.filter((x) => !x.lead.firstResponseAt && x.sla.state === "breached");
  const qualified = last30.filter((x) => x.tier !== "Cold").length;
  const upcoming = d.viewings.filter((v) => (v.status === "Confirmed" || v.status === "Pending") && t(v.scheduledAt) >= d.now - 2 * MS_HOUR);
  const negotiating = open.filter((x) => x.lead.status === "Negotiating");
  const pipelineValue = new Set(negotiating.map((x) => x.lead.propertyId).filter(Boolean)).size
    ? [...new Set(negotiating.map((x) => x.lead.propertyId).filter(Boolean) as string[])]
        .map((id) => d.properties.find((p) => p.id === id))
        .filter((p): p is Property => !!p && p.purpose === "Sale")
        .reduce((s, p) => s + p.price, 0)
    : 0;

  return {
    totalListings: d.properties.length,
    available: d.properties.filter((p) => p.status === "Available").length,
    newLeads7d: thisWeek,
    leadsChangePct: change,
    openLeads: open.length,
    breachedCount: breached.length,
    medianResponseMs: median(respTimes),
    slaMetPct: responded.length ? Math.round((slaMet / responded.length) * 100) : null,
    qualifiedSharePct: last30.length ? Math.round((qualified / last30.length) * 100) : null,
    last30Count: last30.length,
    upcomingViewings: upcoming.length,
    pendingViewings: d.viewings.filter((v) => v.status === "Pending").length,
    pipelineValue,
    negotiatingCount: negotiating.length,
  };
}

export type AttentionItem = {
  id: string;
  kind: "unanswered" | "followup" | "viewing" | "hot";
  title: string;
  detail: string;
  leadId?: string;
  viewingId?: string;
  severity: 0 | 1 | 2; // 2 = urgent
};

/** “What should someone do right now?” — the heart of the lead-leakage story. */
export function attentionQueue(d: Dataset, limit = 8): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const x of withScores(d)) {
    const { lead } = x;
    if (lead.status === "Won" || lead.status === "Lost") continue;
    if (!lead.firstResponseAt && x.sla.state === "breached") {
      const hrs = Math.round((d.now - t(lead.createdAt)) / MS_HOUR);
      items.push({
        id: `u-${lead.id}`, kind: "unanswered", leadId: lead.id, severity: x.tier === "Hot" || hrs > 24 ? 2 : 1,
        title: `${lead.customerName} is waiting`,
        detail: `No response for ${hrs < 48 ? `${hrs} h` : `${Math.round(hrs / 24)} days`} · ${x.tier} lead via ${lead.source}`,
      });
    } else if (lead.nextFollowUpAt && t(lead.nextFollowUpAt) <= d.now) {
      items.push({
        id: `f-${lead.id}`, kind: "followup", leadId: lead.id, severity: 1,
        title: `Follow up with ${lead.customerName}`,
        detail: `Follow-up was due ${Math.max(1, Math.round((d.now - t(lead.nextFollowUpAt)) / MS_HOUR))} h ago`,
      });
    }
  }
  for (const v of d.viewings) {
    if (v.status === "Pending" && t(v.scheduledAt) > d.now) {
      const hoursTo = Math.round((t(v.scheduledAt) - d.now) / MS_HOUR);
      items.push({
        id: `v-${v.id}`, kind: "viewing", viewingId: v.id, leadId: v.leadId, severity: hoursTo < 48 ? 2 : 1,
        title: `Confirm viewing for ${v.customerName}`,
        detail: `Requested slot is in ${hoursTo < 48 ? `${hoursTo} h` : `${Math.round(hoursTo / 24)} days`} and still unconfirmed`,
      });
    }
  }
  return items.sort((a, b) => b.severity - a.severity).slice(0, limit);
}

/* ------------------------------------------------------------------- trend */

export function dailyTrend(d: Dataset, days = 30) {
  const scored = withScores(d);
  const start = startOfDay(new Date(d.now - (days - 1) * MS_DAY)).getTime();
  const buckets = new Map<string, { date: string; leads: number; qualified: number }>();
  for (let i = 0; i < days; i++) {
    const day = new Date(start + i * MS_DAY);
    buckets.set(toLocalDateKey(day), {
      date: day.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      leads: 0,
      qualified: 0,
    });
  }
  for (const x of scored) {
    const b = buckets.get(toLocalDateKey(new Date(x.lead.createdAt)));
    if (!b) continue;
    b.leads += 1;
    if (x.tier !== "Cold") b.qualified += 1;
  }
  return [...buckets.values()];
}

/* ----------------------------------------------------------- source quality */

export function sourceQuality(d: Dataset) {
  const scored = withScores(d);
  const by = new Map<LeadSource, typeof scored>();
  for (const x of scored) by.set(x.lead.source, [...(by.get(x.lead.source) ?? []), x]);
  return [...by.entries()]
    .map(([source, xs]) => {
      const viewed = xs.filter((x) => d.viewings.some((v) => v.leadId === x.lead.id && v.status !== "Cancelled" && v.status !== "Declined")).length;
      const resp = xs.filter((x) => x.lead.firstResponseAt).map((x) => t(x.lead.firstResponseAt!) - t(x.lead.createdAt));
      return {
        source,
        leads: xs.length,
        qualifiedPct: Math.round((xs.filter((x) => x.tier !== "Cold").length / xs.length) * 100),
        viewingPct: Math.round((viewed / xs.length) * 100),
        won: xs.filter((x) => x.lead.status === "Won").length,
        medianResponseMs: median(resp),
      };
    })
    .sort((a, b) => b.leads - a.leads);
}

/* ------------------------------------------------------------------ funnel */

export function funnel(d: Dataset) {
  const total = d.leads.length;
  const contacted = d.leads.filter((l) => l.firstResponseAt).length;
  const viewed = d.leads.filter((l) => d.viewings.some((v) => v.leadId === l.id && v.status !== "Cancelled" && v.status !== "Declined")).length;
  const negotiating = d.leads.filter((l) => l.status === "Negotiating" || l.status === "Won").length;
  const won = d.leads.filter((l) => l.status === "Won").length;
  const stages = [
    { stage: "Leads", value: total },
    { stage: "Contacted", value: contacted },
    { stage: "Viewing booked", value: viewed },
    { stage: "Negotiating", value: negotiating },
    { stage: "Won", value: won },
  ];
  return stages.map((s, i) => ({
    ...s,
    ofPreviousPct: i === 0 ? 100 : stages[i - 1].value ? Math.round((s.value / stages[i - 1].value) * 100) : 0,
    ofTotalPct: total ? Math.round((s.value / total) * 100) : 0,
  }));
}

export function responseBuckets(d: Dataset) {
  const scored = withScores(d).filter((x) => x.lead.status !== "Won" || x.lead.firstResponseAt);
  const buckets = [
    { label: "Under 1 h", count: 0 },
    { label: "1–4 h", count: 0 },
    { label: "4–24 h", count: 0 },
    { label: "Over 24 h", count: 0 },
    { label: "No response yet", count: 0 },
  ];
  for (const x of scored) {
    if (!x.lead.firstResponseAt) {
      if (x.lead.status !== "Lost") buckets[4].count += 1;
      continue;
    }
    const ms = t(x.lead.firstResponseAt) - t(x.lead.createdAt);
    buckets[ms < MS_HOUR ? 0 : ms < 4 * MS_HOUR ? 1 : ms < MS_DAY ? 2 : 3].count += 1;
  }
  return buckets;
}

/* ------------------------------------------------------- inventory insights */

export function areaDemand(d: Dataset) {
  const byArea = new Map<string, { area: string; slug: string; listings: number; leads: number; psf: number[] }>();
  for (const p of d.properties) {
    const e = byArea.get(p.location.areaSlug) ?? { area: p.location.area, slug: p.location.areaSlug, listings: 0, leads: 0, psf: [] };
    if (p.status === "Available") e.listings += 1;
    if (p.purpose === "Sale" && categoryOf(p.type) === "residential" && p.areaSqft > 0) e.psf.push(p.price / p.areaSqft);
    byArea.set(p.location.areaSlug, e);
  }
  const propArea = new Map(d.properties.map((p) => [p.id, p.location.areaSlug]));
  const cutoff = d.now - 45 * MS_DAY;
  for (const l of d.leads) {
    if (t(l.createdAt) < cutoff) continue;
    const slug = l.propertyId ? propArea.get(l.propertyId) : undefined;
    if (slug && byArea.has(slug)) byArea.get(slug)!.leads += 1;
  }
  return [...byArea.values()]
    .map((e) => ({
      area: e.area, slug: e.slug, listings: e.listings, leads: e.leads,
      leadsPerListing: e.listings ? Number((e.leads / e.listings).toFixed(1)) : e.leads,
      medianPsf: median(e.psf),
    }))
    .sort((a, b) => b.leadsPerListing - a.leadsPerListing);
}

export interface InventoryFinding {
  propertyId: string;
  kind: "quiet" | "overpriced" | "presentation" | "hot";
  title: string;
  detail: string;
  action: string;
}

export function inventoryFindings(d: Dataset): InventoryFinding[] {
  const out: InventoryFinding[] = [];
  const available = d.properties.filter((p) => p.status === "Available");
  const cutoff = d.now - 30 * MS_DAY;
  const leads30 = (id: string) => d.leads.filter((l) => l.propertyId === id && t(l.createdAt) >= cutoff).length;
  const viewMedian = median(available.map((p) => p.views)) ?? 0;

  // Price positioning vs. same-area, same-category sale comps
  const comps = (p: Property) => {
    const same = available.filter((c) => c.id !== p.id && c.purpose === p.purpose && categoryOf(c.type) === categoryOf(p.type) && c.areaSqft > 0 && c.location.areaSlug === p.location.areaSlug);
    return same.length >= 2 ? { list: same, basis: p.location.area } : { list: available.filter((c) => c.id !== p.id && c.purpose === p.purpose && categoryOf(c.type) === categoryOf(p.type) && c.areaSqft > 0), basis: "all areas" };
  };

  for (const p of available) {
    const l30 = leads30(p.id);
    const comp = comps(p);
    const medPsf = median(comp.list.map((c) => c.price / c.areaSqft));
    const psf = p.areaSqft > 0 ? p.price / p.areaSqft : 0;
    const completeness = listingCompleteness(p).score;

    if (medPsf && comp.list.length >= 2 && psf > medPsf * 1.2 && l30 <= 1) {
      out.push({
        propertyId: p.id, kind: "overpriced",
        title: `${p.title} is priced ${Math.round((psf / medPsf - 1) * 100)}% above comparable listings`,
        detail: `${l30} inquir${l30 === 1 ? "y" : "ies"} in 30 days; median comparable is ৳${Math.round(medPsf).toLocaleString("en-BD")}/sqft (${comp.basis}, n=${comp.list.length}).`,
        action: "Review the asking price or add what justifies the premium.",
      });
    }
    if (p.views > viewMedian * 1.1 && l30 === 0) {
      out.push({
        propertyId: p.id, kind: "quiet",
        title: `${p.title} gets views but no inquiries`,
        detail: `${p.views} views (catalogue median ${Math.round(viewMedian)}), 0 inquiries in 30 days.`,
        action: "Check the price, photos and call-to-action — attention isn't converting.",
      });
    }
    if (completeness < 80 && p.views >= viewMedian) {
      out.push({
        propertyId: p.id, kind: "presentation",
        title: `${p.title} has an incomplete listing`,
        detail: `Completeness ${completeness}% while views are at or above median.`,
        action: "Add the missing details shown in the listing-completeness panel.",
      });
    }
    if (l30 >= 4) {
      out.push({
        propertyId: p.id, kind: "hot",
        title: `${p.title} is drawing demand`,
        detail: `${l30} inquiries in 30 days.`,
        action: "Prioritise follow-up and consider featuring or negotiating from strength.",
      });
    }
  }
  const rank = { hot: 0, overpriced: 1, quiet: 2, presentation: 3 } as const;
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]);
}

/* ---------------------------------------------------------------- advisors */

export function advisorStats(d: Dataset, agentIds: string[]) {
  const scored = withScores(d);
  return agentIds.map((id) => {
    const mine = scored.filter((x) => x.lead.agentId === id);
    const resp = mine.filter((x) => x.lead.firstResponseAt).map((x) => t(x.lead.firstResponseAt!) - t(x.lead.createdAt));
    return {
      agentId: id,
      listings: d.properties.filter((p) => p.agentId === id).length,
      leads: mine.length,
      open: mine.filter((x) => x.lead.status !== "Won" && x.lead.status !== "Lost").length,
      awaiting: mine.filter((x) => !x.lead.firstResponseAt && x.sla.state === "breached").length,
      won: mine.filter((x) => x.lead.status === "Won").length,
      medianResponseMs: median(resp),
      viewings: d.viewings.filter((v) => v.agentId === id && v.status !== "Cancelled" && v.status !== "Declined").length,
    };
  });
}

export function listingStatusBreakdown(properties: Property[]) {
  const counts = new Map<string, number>();
  for (const p of properties) counts.set(p.status, (counts.get(p.status) ?? 0) + 1);
  return [...counts.entries()].map(([name, value]) => ({ name, value }));
}
