"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Archive, ArchiveRestore, Eye, Pencil, Plus, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { useInventory } from "@/lib/inventory";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { archiveProperty, restoreProperty, updateProperty } from "@/redux/slices/inventorySlice";
import { MS_DAY } from "@/lib/crm/time";
import { useNow } from "@/lib/crm/use-crm";
import { listingCompleteness } from "@/lib/crm/trust";
import { formatBDT } from "@/lib/utils";
import type { Property, PropertyStatus } from "@/types/property";

const STATUSES: PropertyStatus[] = ["Available", "Under Offer", "Sold", "Rented"];
const statusVariant: Record<PropertyStatus, "success" | "danger" | "warning" | "neutral"> = { Available: "success", Sold: "danger", Rented: "neutral", "Under Offer": "warning" };
const selectClass = "h-9 rounded-[var(--radius-sm)] border border-border-strong bg-surface px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export default function DashboardPropertiesPage() {
  return (
    <HydrationGate>
      <title>Properties | ListEasy BD Desk</title>
      <Properties />
    </HydrationGate>
  );
}

function Properties() {
  const { all, archivedIds } = useInventory();
  const leads = useAppSelector((s) => s.crm.leads);
  const dispatch = useAppDispatch();
  const now = useNow();
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [showArchived, setShowArchived] = React.useState(false);

  const leads30 = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const l of leads) if (l.propertyId && now - +new Date(l.createdAt) <= 30 * MS_DAY) m.set(l.propertyId, (m.get(l.propertyId) ?? 0) + 1);
    return m;
  }, [leads, now]);

  const rows = all.filter((p) => {
    if (archivedIds.has(p.id) !== showArchived) return false;
    if (status !== "all" && p.status !== status) return false;
    const n = q.trim().toLowerCase();
    return !n || `${p.title} ${p.location.area} ${p.type}`.toLowerCase().includes(n);
  });

  const setProp = (p: Property, patch: Partial<Property>, msg: string) => {
    dispatch(updateProperty({ id: p.id, patch }));
    toast.success(msg, { description: p.title });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Inventory" title="Properties">
        <Button asChild>
          <Link href="/dashboard/properties/new"><Plus className="mr-2 h-4 w-4" />Add property</Link>
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor="prop-search" className="sr-only">Search properties</label>
          <Input id="prop-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, area or type" className="h-10 pl-9" />
        </div>
        <select aria-label="Status" className={`${selectClass} h-10`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Any status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" /> Show archived ({archivedIds.size})
        </label>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={showArchived ? "Nothing archived" : "No properties match"} description="Adjust the filters or add a new listing." />
      ) : (
        <div className="relative overflow-x-auto rounded-[var(--radius-md)] border border-border bg-surface">
          <table className="w-full min-w-[920px] border-collapse text-sm">
            <caption className="sr-only">Property inventory</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-caption-foreground">
                {["Property", "Price", "Status", "Complete", "Views", "Leads · 30 d", ""].map((h, i) => <th key={i} scope="col" className="p-3 font-medium">{h || <span className="sr-only">Actions</span>}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface-muted/50">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-surface-muted">
                        <Image src={p.images[0]} alt="" fill sizes="56px" className="object-cover" />
                      </div>
                      <div className="min-w-0">
                        <Link href={`/properties/${p.slug}`} className="block max-w-[18rem] truncate font-medium text-foreground hover:text-accent-strong">{p.title}</Link>
                        <p className="text-xs text-muted-foreground">{p.type} · {p.location.area} · {p.purpose}</p>
                      </div>
                    </div>
                  </td>
                  <td className="ledger-value p-3">{formatBDT(p.price)}{p.purpose === "Rent" && <span className="text-xs text-muted-foreground"> /mo</span>}</td>
                  <td className="p-3">
                    <label className="sr-only" htmlFor={`st-${p.id}`}>Status of {p.title}</label>
                    <select id={`st-${p.id}`} className={selectClass} value={p.status} onChange={(e) => setProp(p, { status: e.target.value as PropertyStatus }, `Marked ${e.target.value}`)}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <span className="sr-only"><Badge variant={statusVariant[p.status]}>{p.status}</Badge></span>
                  </td>
                  <td className="ledger-value p-3">{listingCompleteness(p).score}%</td>
                  <td className="ledger-value p-3">{p.views}</td>
                  <td className="ledger-value p-3">{leads30.get(p.id) ?? 0}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => setProp(p, { featured: !p.featured }, p.featured ? "Removed from featured" : "Featured on homepage")} aria-pressed={p.featured} aria-label={p.featured ? `Unfeature ${p.title}` : `Feature ${p.title}`} className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] hover:bg-surface-muted">
                        <Star className={`h-4 w-4 ${p.featured ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                      </button>
                      <Link href={`/dashboard/properties/${p.id}/edit`} aria-label={`Edit ${p.title}`} className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] hover:bg-surface-muted"><Pencil className="h-4 w-4 text-muted-foreground" /></Link>
                      <Link href={`/properties/${p.slug}`} aria-label={`View ${p.title} publicly`} className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] hover:bg-surface-muted"><Eye className="h-4 w-4 text-muted-foreground" /></Link>
                      {archivedIds.has(p.id) ? (
                        <button type="button" onClick={() => { dispatch(restoreProperty(p.id)); toast.success("Restored", { description: p.title }); }} aria-label={`Restore ${p.title}`} className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] hover:bg-surface-muted"><ArchiveRestore className="h-4 w-4 text-muted-foreground" /></button>
                      ) : (
                        <button type="button" onClick={() => { dispatch(archiveProperty(p.id)); toast.success("Archived", { description: `${p.title} is hidden from the public site.` }); }} aria-label={`Archive ${p.title}`} className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] hover:bg-surface-muted"><Archive className="h-4 w-4 text-muted-foreground" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Changes apply immediately to listings, search, comparison and matching. Stored in this browser (demo).</p>
    </div>
  );
}
