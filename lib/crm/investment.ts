import type { Property } from "@/types/property";
import { categoryOf } from "./matching";

export interface InvestmentSnapshot {
  grossYieldPct: number;
  estMonthlyRent: number;
  rentPerSqft: number;
  basis: "same-area" | "citywide";
  sampleSize: number;
  confidence: "low" | "moderate";
  assumptions: string[];
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Gross rental yield estimated ONLY from the rent listings in this catalogue
 * (monthly rent ÷ sqft, median). It is deliberately not net of maintenance,
 * vacancy, tax or service charge, and it says so.
 */
export function investmentSnapshot(property: Property, catalogue: Property[]): InvestmentSnapshot | null {
  if (property.purpose !== "Sale" || categoryOf(property.type) !== "residential" || property.price <= 0) return null;
  const rents = catalogue.filter((p) => p.purpose === "Rent" && categoryOf(p.type) === "residential" && p.areaSqft > 0 && p.price > 0);
  const sameArea = rents.filter((p) => p.location.areaSlug === property.location.areaSlug);
  const pool = sameArea.length >= 1 ? sameArea : rents;
  if (pool.length === 0) return null;
  const rentPerSqft = median(pool.map((p) => p.price / p.areaSqft));
  const estMonthlyRent = Math.round(rentPerSqft * property.areaSqft);
  const grossYieldPct = ((estMonthlyRent * 12) / property.price) * 100;
  const basis = sameArea.length >= 1 ? "same-area" : "citywide";
  return {
    grossYieldPct,
    estMonthlyRent,
    rentPerSqft,
    basis,
    sampleSize: pool.length,
    confidence: pool.length >= 3 ? "moderate" : "low",
    assumptions: [
      `Median rent per sqft from ${pool.length} rent listing${pool.length === 1 ? "" : "s"} in this catalogue (${basis === "same-area" ? property.location.area : "all areas"}).`,
      "Gross yield: before vacancy, maintenance, service charges and tax.",
      "An estimate for comparison only — not a valuation or a rental guarantee.",
    ],
  };
}
