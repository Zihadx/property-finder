import type { Lead, LeadPriority, Viewing } from "@/types/inquiry";
import { MS_HOUR } from "./time";

export type LeadTier = "Hot" | "Warm" | "Cold";

export interface ScoreFactor {
  label: string;
  points: number;
  max: number;
}

export interface LeadScore {
  score: number;
  tier: LeadTier;
  factors: ScoreFactor[];
}

const TIMELINE_POINTS = { Immediately: 25, "1–3 months": 20, "3–6 months": 10, "Just exploring": 2 } as const;
const FINANCING_POINTS = { Cash: 20, "Bank loan": 14, "Need guidance": 7 } as const;

/**
 * Transparent qualification score (0–100). Every point is traceable to a
 * stated fact on the lead — no hidden model. Leads without a Buyer Brief can
 * still score, but cap out lower: the point of the brief is to remove guessing.
 */
export function scoreLead(lead: Lead, viewings: Viewing[] = []): LeadScore {
  const factors: ScoreFactor[] = [];
  const add = (label: string, points: number, max: number) => factors.push({ label, points, max });

  const b = lead.brief;
  add("Timeline stated", b ? TIMELINE_POINTS[b.timeline] : 0, 25);
  add("Financing clarity", b ? FINANCING_POINTS[b.financing] : 0, 20);
  add("Budget range given", b && b.budgetMax > 0 ? 15 : 0, 15);
  add("Specific listing of interest", lead.propertyId ? 15 : b && b.areas.length > 0 ? 8 : 0, 15);
  const hasViewing = viewings.some((v) => v.leadId === lead.id || (v.customerPhone === lead.customerPhone && v.propertyId === lead.propertyId));
  add("Requested a viewing", hasViewing || lead.status === "Viewing Scheduled" || lead.status === "Negotiating" ? 15 : 0, 15);
  add("Detailed message", lead.message.trim().length >= 40 ? 5 : lead.message.trim().length >= 12 ? 2 : 0, 5);
  add("Reachable phone", /^(\+?880|0)1[3-9]\d{8}$/.test(lead.customerPhone.replace(/[\s-]/g, "")) ? 5 : 0, 5);

  const score = Math.min(100, factors.reduce((s, f) => s + f.points, 0));
  const tier: LeadTier = score >= 65 ? "Hot" : score >= 38 ? "Warm" : "Cold";
  return { score, tier, factors };
}

export function suggestedPriority(tier: LeadTier): LeadPriority {
  return tier === "Hot" ? "High" : tier === "Warm" ? "Medium" : "Low";
}

/** Target time to first response. Hot leads get a tighter promise. */
export function slaTargetMs(tier: LeadTier): number {
  return tier === "Hot" ? 1 * MS_HOUR : 4 * MS_HOUR;
}

export type SlaState = "met" | "within" | "breached" | "not-applicable";

export interface SlaInfo {
  state: SlaState;
  targetMs: number;
  elapsedMs: number; // time to first response, or waiting time so far
}

export function slaFor(lead: Lead, tier: LeadTier, now: number): SlaInfo {
  const targetMs = slaTargetMs(tier);
  const created = new Date(lead.createdAt).getTime();
  if (lead.firstResponseAt) {
    const elapsed = new Date(lead.firstResponseAt).getTime() - created;
    return { state: elapsed <= targetMs ? "met" : "breached", targetMs, elapsedMs: elapsed };
  }
  if (lead.status === "Won" || lead.status === "Lost") return { state: "not-applicable", targetMs, elapsedMs: 0 };
  const waiting = now - created;
  return { state: waiting > targetMs ? "breached" : "within", targetMs, elapsedMs: waiting };
}
