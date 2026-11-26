import { properties } from "@/data/properties";
import { areas } from "@/data/areas";
import { MS_DAY, MS_HOUR, slotToIso, startOfDay, toLocalDateKey } from "@/lib/crm/time";
import { CATEGORY_TYPES, categoryOf } from "@/lib/crm/matching";
import { scoreLead, suggestedPriority } from "@/lib/crm/scoring";
import { VIEWING_SLOTS } from "@/types/inquiry";
import type {
  BuyerBrief,
  Lead,
  LeadSource,
  LeadStatus,
  Viewing,
  ViewingStatus,
} from "@/types/inquiry";

/**
 * DEMO DATA. Deterministic (seeded PRNG) and generated relative to "now", so
 * the dashboard always shows a believable last-45-days window. Every person
 * and number here is fictional; every dashboard metric is derived from these
 * records — nothing is hand-typed.
 */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  "Tanvir Hasan", "Farzana Akter", "James Whitfield", "Rafiq Islam", "Nasima Begum", "Kamrul Hasan", "Shirin Sultana",
  "Mahin Chowdhury", "Ayesha Siddika", "Delwar Hossain", "Rima Aktar", "Habibur Rahman", "Sadia Rahman", "Imtiaz Ahmed",
  "Tahmina Khanam", "Arif Mahmud", "Nabila Karim", "Shafiqul Alam", "Moushumi Haque", "Zahid Hossain", "Lamia Tabassum",
  "Rashed Khan", "Sumaiya Islam", "Fahim Reza", "Anika Tasnim", "Mostafa Kamal", "Jannatul Ferdous", "Sohel Rana",
  "Ishrat Jahan", "Naimur Rahman", "Dilruba Yasmin", "Hasan Mahmud", "Tania Sultana", "Rubel Hossain", "Nusrat Sharmin",
  "Alamgir Kabir", "Maliha Chowdhury", "Faisal Ahmed", "Rokeya Begum", "Sakib Al Hasan", "Priya Das", "Tariq Aziz",
  "Samira Noor", "Jubayer Ahmed", "Mehnaz Rahim", "Kawsar Ali",
];

const MESSAGES: Record<string, string[]> = {
  residential: [
    "Is this still available? We would like to see it this week.",
    "Can the price be negotiated? We are ready to decide quickly.",
    "Does the flat have gas line and generator backup? Looking for a family home.",
    "Interested for my parents. Is the building lift accessible and the road wide?",
    "Please share the handover timeline and payment schedule.",
    "Can I get a floor plan? Comparing with two other listings.",
  ],
  land: [
    "Is the plot title clear? Can you share the mouza and khatian details?",
    "What is the road width and is the plot corner-facing?",
    "Looking at this as a long-term investment. Any development nearby?",
  ],
  commercial: [
    "Interested for a boutique. What is the frontage width?",
    "Is the space fitted out? Need it for a small office team.",
    "What is the service charge and is parking included?",
  ],
};

const FIRST_NOTES = [
  "Called — prefers evenings after 6 PM.",
  "Shared brochure on WhatsApp. Waiting for family decision.",
  "Asked about financing; sent bank partner list.",
  "Compared with a similar unit in the next area. Offered second option.",
  "Confirmed budget is firm. Wants top-floor or corner unit.",
  "Spoke to spouse as well — both want to visit together.",
];

interface Spec {
  daysAgo: number;
  hour: number;
  status: LeadStatus;
  source: LeadSource;
  propertyId: string;
  name: string;
  phone: string;
  message: string;
  respondedAfterMin?: number;
}

/** The original 12 hand-authored inquiries, kept (re-expressed relative to today). */
const ORIGINAL: Spec[] = [
  { daysAgo: 2, hour: 9, status: "New", source: "Facebook", propertyId: "prp-001", name: "Tanvir Hasan", phone: "01711000001", message: "Is this still available? Can I visit this weekend?" },
  { daysAgo: 3, hour: 11, status: "Contacted", source: "Website", propertyId: "prp-004", name: "Farzana Akter", phone: "01811000002", message: "What's the minimum lease term?", respondedAfterMin: 95 },
  { daysAgo: 4, hour: 10, status: "Viewing Scheduled", source: "Referral", propertyId: "prp-007", name: "James Whitfield", phone: "01911000003", message: "Is the penthouse furnished? Need it for embassy staff.", respondedAfterMin: 25 },
  { daysAgo: 2, hour: 15, status: "New", source: "WhatsApp", propertyId: "prp-002", name: "Rafiq Islam", phone: "01611000004", message: "Can the price be negotiated?" },
  { daysAgo: 9, hour: 14, status: "Contacted", source: "Website", propertyId: "prp-016", name: "Nasima Begum", phone: "01511000005", message: "Looking for something with rooftop access, this looks perfect.", respondedAfterMin: 40 },
  { daysAgo: 13, hour: 12, status: "Won", source: "Facebook", propertyId: "prp-003", name: "Kamrul Hasan", phone: "01711000006", message: "Is parking included?", respondedAfterMin: 180 },
  { daysAgo: 1, hour: 16, status: "New", source: "Walk-in", propertyId: "prp-009", name: "Shirin Sultana", phone: "01811000007", message: "Interested for a boutique. What's the frontage width?" },
  { daysAgo: 10, hour: 10, status: "Contacted", source: "Website", propertyId: "prp-005", name: "Mahin Chowdhury", phone: "01911000008", message: "First-time buyer, need financing guidance.", respondedAfterMin: 310 },
  { daysAgo: 1, hour: 19, status: "New", source: "WhatsApp", propertyId: "prp-012", name: "Ayesha Siddika", phone: "01611000009", message: "Can I bring a pet?" },
  { daysAgo: 8, hour: 13, status: "Viewing Scheduled", source: "Referral", propertyId: "prp-014", name: "Delwar Hossain", phone: "01511000010", message: "Need it move-in ready by next month.", respondedAfterMin: 20 },
  { daysAgo: 18, hour: 9, status: "Lost", source: "Facebook", propertyId: "prp-010", name: "Rima Aktar", phone: "01711000011", message: "Is the flat vacant now?", respondedAfterMin: 700 },
  { daysAgo: 2, hour: 12, status: "New", source: "Website", propertyId: "prp-008", name: "Habibur Rahman", phone: "01811000012", message: "Is the gas line connection confirmed?" },
];

function pick<T>(rnd: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rnd() * arr.length)];
}

function weightedPick<T>(rnd: () => number, items: T[], weight: (t: T) => number): T {
  const total = items.reduce((s, i) => s + weight(i), 0);
  let r = rnd() * total;
  for (const it of items) {
    r -= weight(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

function statusFor(rnd: () => number, ageDays: number): LeadStatus {
  const r = rnd();
  if (ageDays > 21) return r < 0.28 ? "Won" : r < 0.62 ? "Lost" : r < 0.72 ? "Negotiating" : r < 0.96 ? "Contacted" : "New";
  if (ageDays > 7) return r < 0.1 ? "Won" : r < 0.22 ? "Lost" : r < 0.38 ? "Negotiating" : r < 0.62 ? "Viewing Scheduled" : r < 0.97 ? "Contacted" : "New";
  // Recent leads: only the very newest are plausibly still unanswered.
  const pNew = ageDays <= 1 ? 0.5 : ageDays <= 3 ? 0.14 : 0.05;
  if (r < pNew) return "New";
  const rest = (r - pNew) / (1 - pNew);
  return rest < 0.6 ? "Contacted" : rest < 0.92 ? "Viewing Scheduled" : "Negotiating";
}

function briefFor(rnd: () => number, propertyId: string): BuyerBrief {
  const p = properties.find((x) => x.id === propertyId)!;
  const cat = categoryOf(p.type);
  const around = p.price * (0.8 + rnd() * 0.5);
  return {
    purpose: p.purpose,
    intent: rnd() < 0.3 ? "Investment" : "Personal use",
    categories: [cat],
    areas: rnd() < 0.7 ? [p.location.areaSlug] : [],
    budgetMin: Math.round((around * 0.8) / 100_000) * 100_000,
    budgetMax: Math.round((around * 1.1) / 100_000) * 100_000,
    bedrooms: cat === "residential" ? Math.max(1, p.bedrooms - (rnd() < 0.3 ? 1 : 0)) : 0,
    timeline: pick(rnd, ["Immediately", "1–3 months", "1–3 months", "3–6 months", "Just exploring"] as const),
    financing: pick(rnd, ["Cash", "Bank loan", "Bank loan", "Need guidance"] as const),
  };
}

export function buildSeedCrm(now: number): { leads: Lead[]; viewings: Viewing[] } {
  const rnd = mulberry32(20260823);
  const specs: Spec[] = [...ORIGINAL];

  const sources: { s: LeadSource; w: number }[] = [
    { s: "Facebook", w: 30 }, { s: "WhatsApp", w: 22 }, { s: "Website", w: 20 },
    { s: "Referral", w: 10 }, { s: "Walk-in", w: 6 }, { s: "Buyer Match", w: 12 },
  ];

  const usedNames = new Set(specs.map((s) => s.name));
  const freeNames = NAMES.filter((n) => !usedNames.has(n));
  const GENERATED = 44;
  for (let i = 0; i < GENERATED; i++) {
    // stratified across 45 days so weekly volume is even, with a little jitter
    const daysAgo = Math.min(44, Math.floor(((i + rnd()) / GENERATED) * 45) + (i % 6 === 0 ? 0 : 1));
    const prop = weightedPick(rnd, properties, (p) => p.views + 20);
    const source = weightedPick(rnd, sources, (x) => x.w).s;
    const cat = categoryOf(prop.type);
    const name = freeNames[i % freeNames.length] + (i >= freeNames.length ? ` ${String.fromCharCode(65 + (i % 26))}.` : "");
    const status = statusFor(rnd, daysAgo);
    specs.push({
      daysAgo,
      hour: 9 + Math.floor(rnd() * 11),
      status,
      source,
      propertyId: prop.id,
      name,
      phone: `01${3 + Math.floor(rnd() * 7)}${String(Math.floor(rnd() * 1e8)).padStart(8, "0")}`,
      message: pick(rnd, MESSAGES[cat]),
      respondedAfterMin: status === "New" ? undefined : Math.round(10 + Math.pow(rnd(), 2.2) * 900),
    });
  }

  const leads: Lead[] = [];
  const viewings: Viewing[] = [];
  const slotTaken = new Set<string>();

  specs.forEach((spec, idx) => {
    const prop = properties.find((p) => p.id === spec.propertyId)!;
    const created = startOfDay(new Date(now)).getTime() - spec.daysAgo * MS_DAY + spec.hour * MS_HOUR;
    const createdAt = new Date(Math.min(created, now - 20 * 60_000)).toISOString();
    const responded = spec.status !== "New";
    const respMin = spec.respondedAfterMin ?? 60;
    const firstResponseAt = responded ? new Date(new Date(createdAt).getTime() + respMin * 60_000).toISOString() : undefined;
    const hasBrief = spec.source === "Buyer Match" || (idx >= ORIGINAL.length && rnd() < 0.3);
    const lead: Lead = {
      id: `inq-${String(idx + 1).padStart(3, "0")}`,
      propertyId: spec.source === "Buyer Match" && rnd() < 0.5 ? undefined : prop.id,
      agentId: prop.agentId,
      customerName: spec.name,
      customerPhone: spec.phone,
      message: spec.message,
      status: spec.status,
      priority: "Medium",
      source: spec.source,
      createdAt,
      firstResponseAt,
      brief: hasBrief ? briefFor(rnd, prop.id) : undefined,
      notes: [],
      activity: [{ id: `act-${idx}-0`, at: createdAt, text: `Lead created via ${spec.source}` }],
    };
    if (responded && firstResponseAt) {
      lead.activity.push({ id: `act-${idx}-1`, at: firstResponseAt, text: "First response sent" });
      lead.notes.push({ id: `note-${idx}-1`, at: firstResponseAt, author: "Advisor", text: pick(rnd, FIRST_NOTES) });
    }
    if (lead.status === "Won") lead.activity.push({ id: `act-${idx}-w`, at: new Date(now - 1 * MS_DAY).toISOString(), text: "Marked Won" });
    if (lead.status === "Lost") lead.activity.push({ id: `act-${idx}-l`, at: new Date(now - 2 * MS_DAY).toISOString(), text: "Marked Lost" });
    if (lead.status === "Contacted" && spec.daysAgo < 12) {
      lead.nextFollowUpAt = new Date(now + (rnd() < 0.5 ? -1 : 1) * Math.ceil(rnd() * 2) * MS_DAY).toISOString();
    }
    lead.priority = suggestedPriority(scoreLead(lead).tier);
    leads.push(lead);

    // Viewings for later-stage leads
    if (["Viewing Scheduled", "Negotiating", "Won"].includes(lead.status) || (lead.status === "Contacted" && rnd() < 0.15)) {
      const leadCreated = new Date(createdAt).getTime();
      const past = lead.status !== "Viewing Scheduled" || spec.daysAgo > 6;
      let when = past
        ? Math.min(leadCreated + (2 + Math.floor(rnd() * 3)) * MS_DAY, now - 2 * MS_DAY)
        : now + (1 + Math.floor(rnd() * 5)) * MS_DAY;
      if (past && when < leadCreated) when = leadCreated + MS_DAY;
      let slot = pick(rnd, VIEWING_SLOTS);
      const dateKey = toLocalDateKey(new Date(when));
      let guard = 0;
      while (slotTaken.has(`${lead.agentId}|${dateKey}|${slot}`) && guard++ < 20) slot = pick(rnd, VIEWING_SLOTS);
      slotTaken.add(`${lead.agentId}|${dateKey}|${slot}`);
      let vstatus: ViewingStatus = past ? "Completed" : rnd() < 0.55 ? "Confirmed" : "Pending";
      if (past && rnd() < 0.1) vstatus = "Cancelled";
      viewings.push({
        id: `vst-${String(viewings.length + 1).padStart(3, "0")}`,
        leadId: lead.id,
        propertyId: prop.id,
        agentId: lead.agentId,
        customerName: lead.customerName,
        customerPhone: lead.customerPhone,
        scheduledAt: slotToIso(dateKey, slot),
        status: vstatus,
        createdAt: new Date(leadCreated + 3 * MS_HOUR).toISOString(),
      });
      lead.activity.push({ id: `act-${idx}-v`, at: new Date(leadCreated + 3 * MS_HOUR).toISOString(), text: `Viewing requested for ${dateKey} ${slot}` });
    }
  });

  leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { leads, viewings };
}

export const areaNameBySlug: Record<string, string> = Object.fromEntries(areas.map((a) => [a.slug, a.name]));
export { CATEGORY_TYPES };
