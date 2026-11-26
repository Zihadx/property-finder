import { properties } from "@/data/properties";
import type { Property, PropertyType } from "@/types/property";

import { filterProperties, type PropertyFilters, type PropertySort } from "@/lib/property-query";

export type { PropertyFilters, PropertySort };

/**
 * All property reads go through this service. Today it reads the mock
 * dataset; swapping to a real API later means changing only this file.
 */
export const propertyService = {
  async list(filters: PropertyFilters = {}, sort: PropertySort = "newest"): Promise<Property[]> {
    return filterProperties(properties, filters, sort);
  },

  async getBySlug(slug: string): Promise<Property | undefined> {
    return properties.find((p) => p.slug === slug);
  },

  async getFeatured(limit = 6): Promise<Property[]> {
    return properties.filter((p) => p.featured).slice(0, limit);
  },

  async getSimilar(property: Property, limit = 3): Promise<Property[]> {
    return properties
      .filter(
        (p) =>
          p.id !== property.id &&
          (p.location.areaSlug === property.location.areaSlug || p.type === property.type)
      )
      .slice(0, limit);
  },

  async getByArea(areaSlug: string): Promise<Property[]> {
    return properties.filter((p) => p.location.areaSlug === areaSlug);
  },

  async getByAgent(agentId: string): Promise<Property[]> {
    return properties.filter((p) => p.agentId === agentId);
  },

  async getByIds(ids: string[]): Promise<Property[]> {
    const idSet = new Set(ids);
    return properties.filter((p) => idSet.has(p.id));
  },

  async listByTypes(types: PropertyType[]): Promise<Property[]> {
    const typeSet = new Set(types);
    return properties.filter((p) => typeSet.has(p.type));
  },

  /** Catalog-wide min/median/max listing price — buyer-facing decision support, not a business metric. */
  async getPriceRange(): Promise<{ min: number; median: number; max: number }> {
    const sorted = [...properties].map((p) => p.price).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    return { min: sorted[0], median, max: sorted[sorted.length - 1] };
  },

  /** How many listings fall into each property type, most common first. */
  async getTypeDistribution(): Promise<{ type: PropertyType; count: number }[]> {
    const counts = new Map<PropertyType, number>();
    for (const p of properties) {
      counts.set(p.type, (counts.get(p.type) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  },
};
