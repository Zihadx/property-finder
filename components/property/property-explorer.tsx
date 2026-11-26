"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { PropertyFiltersSidebar } from "@/components/property/property-filters-sidebar";
import { PropertyToolbar } from "@/components/property/property-toolbar";
import { PropertyGrid } from "@/components/property/property-grid";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { properties as seed } from "@/data/properties";
import { useInventory } from "@/lib/inventory";
import { filterProperties, filtersFromParams } from "@/lib/property-query";

const PAGE_SIZE = 9;

/** Filters + sort + pagination over the LIVE catalogue (seed + dashboard edits − archived). */
export function PropertyExplorer({ onCount }: { onCount?: never }) {
  void onCount;
  const params = useSearchParams();
  const { properties, hydrated } = useInventory();
  const source = hydrated ? properties : seed; // seed until hydrated, so the server HTML has real results

  const { filters, sort } = filtersFromParams((k) => params.get(k));
  const view = params.get("view") === "list" ? "list" : "grid";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);

  const results = React.useMemo(() => filterProperties(source, filters, sort), [source, filters.area, filters.type, filters.status, filters.purpose, filters.featured, filters.minPrice, filters.maxPrice, filters.bedrooms, filters.query, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageResults = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function buildHref(target: number) {
    const p = new URLSearchParams(params.toString());
    p.delete("page");
    if (target > 1) p.set("page", String(target));
    const qs = p.toString();
    return qs ? `/properties?${qs}` : "/properties";
  }

  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:gap-12">
      <PropertyFiltersSidebar />
      <div className="min-w-0 flex-1">
        <PropertyToolbar resultCount={results.length} />
        <div className="mt-8" aria-live="polite">
          {results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No properties match these filters"
              description="Loosen a filter, or tell us what you need and we’ll rank what’s available."
              action={<div className="flex gap-3"><Button asChild variant="outline"><Link href="/properties">Clear filters</Link></Button><Button asChild><Link href="/match">Find my match</Link></Button></div>}
            />
          ) : (
            <PropertyGrid properties={pageResults} view={view} />
          )}
        </div>
        <Pagination currentPage={current} totalPages={totalPages} buildHref={buildHref} />
      </div>
    </div>
  );
}
