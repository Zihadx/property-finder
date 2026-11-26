import type { PropertyType } from "./property";

/** Pipeline stages, in order. "Won" and "Lost" are terminal. */
export const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Viewing Scheduled",
  "Negotiating",
  "Won",
  "Lost",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type LeadPriority = "Low" | "Medium" | "High";
export type LeadSource = "Website" | "Facebook" | "WhatsApp" | "Referral" | "Walk-in" | "Buyer Match";

export type BuyerIntent = "Personal use" | "Investment";
export type BuyerTimeline = "Immediately" | "1–3 months" | "3–6 months" | "Just exploring";
export type BuyerFinancing = "Cash" | "Bank loan" | "Need guidance";
export type PropertyCategory = "residential" | "land" | "commercial";

/** What a buyer told us in the Buyer Match flow — structured, not a free-text message. */
export interface BuyerBrief {
  purpose: "Sale" | "Rent";
  intent: BuyerIntent;
  categories: PropertyCategory[];
  areas: string[]; // area slugs; empty = flexible
  budgetMin: number;
  budgetMax: number;
  bedrooms: number; // minimum; 0 = not relevant
  timeline: BuyerTimeline;
  financing: BuyerFinancing;
}

export interface LeadNote {
  id: string;
  text: string;
  at: string; // ISO
  author: string;
}

export interface LeadActivity {
  id: string;
  at: string; // ISO
  text: string;
}

export interface Lead {
  id: string;
  propertyId?: string; // specific listing the inquiry came from (optional for Buyer Match)
  agentId: string;
  customerName: string;
  customerPhone: string;
  message: string;
  status: LeadStatus;
  priority: LeadPriority;
  source: LeadSource;
  createdAt: string; // ISO datetime
  firstResponseAt?: string; // ISO — first time an advisor acted on the lead
  nextFollowUpAt?: string; // ISO
  brief?: BuyerBrief;
  matchedPropertyIds?: string[];
  notes: LeadNote[];
  activity: LeadActivity[];
  /** True when created from this browser's public forms — powers "My requests". */
  mine?: boolean;
}

/** Back-compat alias used by older components. */
export type Inquiry = Lead;
export type InquiryStatus = LeadStatus;
export type InquiryPriority = LeadPriority;

export type ViewingStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled" | "Declined";

export interface Viewing {
  id: string;
  leadId?: string;
  propertyId: string;
  agentId: string;
  customerName: string;
  customerPhone: string;
  scheduledAt: string; // local ISO "YYYY-MM-DDTHH:mm:00"
  status: ViewingStatus;
  createdAt: string; // ISO
  note?: string;
  mine?: boolean;
}
export type SiteVisit = Viewing;

export const VIEWING_SLOTS = ["09:00", "10:30", "12:00", "14:00", "15:30", "17:00"] as const;
export type ViewingSlot = (typeof VIEWING_SLOTS)[number];

export type { PropertyType };
