import type { Property } from "@/types/property";
import { categoryOf } from "./matching";

export interface TrustCheck {
  label: string;
  passed: boolean;
  detail: string;
}

/**
 * Listing completeness — what the agency has actually provided on this record.
 * Nothing here claims independent verification; no document is ever marked
 * verified because the demo has none.
 */
export function listingCompleteness(p: Property): { checks: TrustCheck[]; score: number } {
  const residential = categoryOf(p.type) === "residential";
  const checks: TrustCheck[] = [
    { label: "Photography", passed: p.images.length >= 3, detail: `${p.images.length} photo${p.images.length === 1 ? "" : "s"} provided` },
    { label: "Written description", passed: p.description.trim().length >= 80, detail: `${p.description.trim().length} characters` },
    { label: "Street-level address", passed: p.location.address.trim().length >= 10, detail: p.location.address },
    { label: "Amenities listed", passed: p.amenities.length >= 3, detail: `${p.amenities.length} listed` },
    { label: "Price stated", passed: p.price > 0, detail: "Asking price shown on the listing" },
    { label: "Named advisor assigned", passed: Boolean(p.agentId), detail: "Direct contact available" },
  ];
  if (residential) {
    checks.push({ label: "Floor details", passed: Boolean(p.floor), detail: p.floor ? `${p.floor} floor${p.totalFloors ? ` of ${p.totalFloors}` : ""}` : "Not provided" });
  }
  const score = Math.round((checks.filter((c) => c.passed).length / checks.length) * 100);
  return { checks, score };
}
