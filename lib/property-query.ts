import type { Property, PropertyStatus, PropertyType } from "@/types/property";

export interface PropertyFilters {
  area?: string;
  type?: PropertyType;
  status?: PropertyStatus;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  purpose?: "Sale" | "Rent";
  featured?: boolean;
  query?: string;
}

export type PropertySort = "newest" | "price-asc" | "price-desc" | "most-viewed";

/** Pure filter + sort used by the server service AND the client explorer, so results are identical. */
export function filterProperties(list: Property[], filters: PropertyFilters = {}, sort: PropertySort = "newest"): Property[] {
  let result = [...list];
  if (filters.area) result = result.filter((p) => p.location.areaSlug === filters.area);
  if (filters.type) result = result.filter((p) => p.type === filters.type);
  if (filters.status) result = result.filter((p) => p.status === filters.status);
  if (filters.purpose) result = result.filter((p) => p.purpose === filters.purpose);
  if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) result = result.filter((p) => p.price >= filters.minPrice!);
  if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) result = result.filter((p) => p.price <= filters.maxPrice!);
  if (typeof filters.bedrooms === "number" && !Number.isNaN(filters.bedrooms)) result = result.filter((p) => p.bedrooms >= filters.bedrooms!);
  if (typeof filters.featured === "boolean") result = result.filter((p) => p.featured === filters.featured);
  if (filters.query) {
    const q = filters.query.toLowerCase().trim();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.location.area.toLowerCase().includes(q) ||
        p.location.address.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q),
    );
  }
  return sortProperties(result, sort);
}

export function sortProperties(list: Property[], sort: PropertySort): Property[] {
  const sorted = [...list];
  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "most-viewed":
      return sorted.sort((a, b) => b.views - a.views);
    default:
      return sorted.sort((a, b) => new Date(b.listedAt).getTime() - new Date(a.listedAt).getTime());
  }
}

/** Parse the URL query string used by /properties into filters. */
export function filtersFromParams(get: (key: string) => string | null | undefined): { filters: PropertyFilters; sort: PropertySort } {
  const num = (k: string) => {
    const v = get(k);
    return v ? Number(v) : undefined;
  };
  return {
    filters: {
      area: get("area") || undefined,
      type: (get("type") as PropertyType) || undefined,
      status: (get("status") as PropertyStatus) || undefined,
      purpose: (get("purpose") as "Sale" | "Rent") || undefined,
      featured: get("featured") === "true" ? true : undefined,
      minPrice: num("minPrice"),
      maxPrice: num("maxPrice"),
      bedrooms: num("bedrooms"),
      query: get("q") || undefined,
    },
    sort: ((get("sort") as PropertySort) || "newest"),
  };
}
