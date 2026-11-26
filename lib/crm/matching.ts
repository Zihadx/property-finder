import type { Property, PropertyType } from "@/types/property";
import type { BuyerBrief, PropertyCategory } from "@/types/inquiry";
import { formatBDT } from "@/lib/utils";

export const CATEGORY_TYPES: Record<PropertyCategory, PropertyType[]> = {
  residential: ["Apartment", "Luxury Apartment", "Duplex", "Penthouse", "House"],
  land: ["Plot", "Land"],
  commercial: ["Commercial Space", "Office", "Shop"],
};

export function categoryOf(type: PropertyType): PropertyCategory {
  return (Object.keys(CATEGORY_TYPES) as PropertyCategory[]).find((c) => CATEGORY_TYPES[c].includes(type)) ?? "residential";
}

export interface MatchResult {
  property: Property;
  score: number; // 0–100
  reasons: string[];
  tradeoffs: string[];
}

/**
 * Explainable match: purpose and availability are hard gates; everything else
 * is weighted (budget 35, area 25, type 20, bedrooms 10, timeline 10) and each
 * point is accompanied by a plain-language reason or trade-off.
 */
export function matchProperty(property: Property, brief: BuyerBrief): MatchResult | null {
  if (property.purpose !== brief.purpose) return null;
  if (property.status !== "Available") return null;

  const reasons: string[] = [];
  const tradeoffs: string[] = [];
  let score = 0;

  // Budget (35)
  const max = brief.budgetMax;
  if (max > 0) {
    if (property.price <= max && property.price >= brief.budgetMin) {
      score += 35;
      reasons.push(`${formatBDT(property.price)} sits inside your ${formatBDT(brief.budgetMin)}–${formatBDT(max)} budget`);
    } else if (property.price < brief.budgetMin) {
      score += 30;
      reasons.push(`${formatBDT(property.price)} is below your budget range — room to negotiate or upgrade`);
    } else if (property.price <= max * 1.1) {
      score += 18;
      tradeoffs.push(`${formatBDT(property.price - max)} above your ceiling (within 10%)`);
    } else {
      tradeoffs.push(`${formatBDT(property.price)} is well above your budget`);
    }
  } else {
    score += 17;
  }

  // Area (25)
  if (brief.areas.length === 0) {
    score += 12;
  } else if (brief.areas.includes(property.location.areaSlug)) {
    score += 25;
    reasons.push(`Located in ${property.location.area}, one of your preferred areas`);
  } else {
    tradeoffs.push(`${property.location.area} is outside your preferred areas`);
  }

  // Type (20)
  const wanted = brief.categories.flatMap((c) => CATEGORY_TYPES[c]);
  if (wanted.length === 0 || wanted.includes(property.type)) {
    score += 20;
    if (wanted.length) reasons.push(`${property.type} matches the kind of property you want`);
  } else {
    tradeoffs.push(`${property.type} isn't in your chosen property types`);
  }

  // Bedrooms (10)
  if (brief.bedrooms > 0 && categoryOf(property.type) === "residential") {
    if (property.bedrooms >= brief.bedrooms) {
      score += 10;
      reasons.push(`${property.bedrooms} bedrooms (you need ${brief.bedrooms}+)`);
    } else if (property.bedrooms === brief.bedrooms - 1) {
      score += 4;
      tradeoffs.push(`One bedroom fewer than you wanted`);
    } else {
      tradeoffs.push(`Only ${property.bedrooms} bedrooms`);
    }
  } else {
    score += 10;
  }

  // Timeline (10) — available now suits urgent buyers
  score += brief.timeline === "Immediately" || brief.timeline === "1–3 months" ? 10 : 8;
  if (brief.timeline === "Immediately") reasons.push("Listed as available now");

  return { property, score: Math.min(100, Math.round(score)), reasons, tradeoffs };
}

export function matchAll(properties: Property[], brief: BuyerBrief, minScore = 45): MatchResult[] {
  return properties
    .map((p) => matchProperty(p, brief))
    .filter((m): m is MatchResult => m !== null && m.score >= minScore)
    .sort((a, b) => b.score - a.score);
}
