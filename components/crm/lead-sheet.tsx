"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarPlus, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { addLeadNote, addViewing, setFollowUp, setLeadPriority, setLeadStatus } from "@/redux/slices/crmSlice";
import { LEAD_STATUSES, type LeadPriority, type LeadStatus } from "@/types/inquiry";
import { agents } from "@/data/agents";
import { useInventory } from "@/lib/inventory";
import { scoreLead, slaFor } from "@/lib/crm/scoring";
import { matchAll } from "@/lib/crm/matching";
import { areaNameBySlug } from "@/data/seed-crm";
import { formatDateTime, slotToIso, timeAgo } from "@/lib/crm/time";
import { useNow } from "@/lib/crm/use-crm";
import { formatBDT } from "@/lib/utils";
import { SlaBadge, TierScore, ViewingStatusBadge } from "./badges";
import { ViewingPicker, type PickerValue } from "./viewing-picker";

const selectClass =
  "h-10 w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function LeadSheet({ leadId, onClose }: { leadId: string | null; onClose: () => void }) {
  const lead = useAppSelector((s) => s.crm.leads.find((l) => l.id === leadId));
  return (
    <Sheet open={Boolean(leadId && lead)} onClose={onClose} title="Lead" panelClassName="max-w-xl">
      {lead && <LeadBody key={lead.id} leadId={lead.id} />}
    </Sheet>
  );
}

function LeadBody({ leadId }: { leadId: string }) {
  const dispatch = useAppDispatch();
  const lead = useAppSelector((s) => s.crm.leads.find((l) => l.id === leadId))!;
  const viewings = useAppSelector((s) => s.crm.viewings);
  const { properties } = useInventory();
  const now = useNow(30_000);
  const [note, setNote] = React.useState("");
  const [booking, setBooking] = React.useState(false);
  const [pick, setPick] = React.useState<PickerValue>({});
  const [bookingProperty, setBookingProperty] = React.useState(lead.propertyId ?? "");

  const iso = () => new Date().toISOString();
  const { score, tier, factors } = scoreLead(lead, viewings);
  const sla = slaFor(lead, tier, now);
  const property = properties.find((p) => p.id === lead.propertyId);
  const agent = agents.find((a) => a.id === lead.agentId);
  const leadViewings = viewings.filter((v) => v.leadId === lead.id || (v.customerPhone === lead.customerPhone && v.propertyId === lead.propertyId));
  const matches = React.useMemo(() => (lead.brief ? matchAll(properties, lead.brief).slice(0, 3) : []), [lead.brief, properties]);
  const bookable = [...new Map([property, ...matches.map((m) => m.property)].filter(Boolean).map((p) => [p!.id, p!])).values()];
  const phoneDigits = lead.customerPhone.replace(/[^\d]/g, "");
  const wa = `https://wa.me/${phoneDigits.startsWith("880") ? phoneDigits : `88${phoneDigits}`}`;

  function confirmBooking() {
    if (!pick.dateKey || !pick.slot || !bookingProperty) return;
    const target = properties.find((p) => p.id === bookingProperty);
    dispatch(
      addViewing({
        leadId: lead.id,
        propertyId: bookingProperty,
        agentId: target?.agentId ?? lead.agentId,
        customerName: lead.customerName,
        customerPhone: lead.customerPhone,
        scheduledAt: slotToIso(pick.dateKey, pick.slot),
        createdAt: iso(),
        status: "Confirmed",
      }),
    );
    dispatch(setLeadStatus({ id: lead.id, status: "Viewing Scheduled", now: iso() }));
    toast.success("Viewing booked", { description: `${lead.customerName} · ${formatDateTime(slotToIso(pick.dateKey, pick.slot))}` });
    setBooking(false);
    setPick({});
  }

  return (
    <div className="flex flex-col gap-6 p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-foreground">{lead.customerName}</h2>
            <p className="ledger-value mt-1 text-sm text-muted-foreground">{lead.customerPhone}</p>
          </div>
          <TierScore tier={tier} score={score} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button asChild size="sm" variant="outline" onClick={() => dispatch(setLeadStatus({ id: lead.id, status: lead.status === "New" ? "Contacted" : lead.status, now: iso() }))}>
            <a href={`tel:${lead.customerPhone}`}><Phone className="h-3.5 w-3.5" /> Call</a>
          </Button>
          <Button asChild size="sm" variant="outline" onClick={() => dispatch(setLeadStatus({ id: lead.id, status: lead.status === "New" ? "Contacted" : lead.status, now: iso() }))}>
            <a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
          </Button>
          <SlaBadge sla={sla} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {lead.source} · received {timeAgo(lead.createdAt, now)} · advisor {agent?.name ?? "—"}
          {lead.mine && " · submitted from this browser"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="ledger-label mb-1.5 block">Stage</span>
          <select className={selectClass} value={lead.status} onChange={(e) => dispatch(setLeadStatus({ id: lead.id, status: e.target.value as LeadStatus, now: iso() }))}>
            {LEAD_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="ledger-label mb-1.5 block">Priority</span>
          <select className={selectClass} value={lead.priority} onChange={(e) => dispatch(setLeadPriority({ id: lead.id, priority: e.target.value as LeadPriority, now: iso() }))}>
            {(["High", "Medium", "Low"] as const).map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <Section title="What they said">
        <p className="text-sm leading-relaxed text-foreground">“{lead.message}”</p>
        {property && (
          <p className="mt-2 text-xs text-muted-foreground">
            About <Link className="text-accent-strong hover:underline" href={`/properties/${property.slug}`}>{property.title}</Link> · {formatBDT(property.price)}
          </p>
        )}
      </Section>

      {lead.brief && (
        <Section title="Buyer brief">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <Fact k="Looking to" v={lead.brief.purpose === "Sale" ? "Buy" : "Rent"} />
            <Fact k="Purpose" v={lead.brief.intent} />
            <Fact k="Budget" v={`${formatBDT(lead.brief.budgetMin)} – ${formatBDT(lead.brief.budgetMax)}`} />
            <Fact k="Timeline" v={lead.brief.timeline} />
            <Fact k="Financing" v={lead.brief.financing} />
            <Fact k="Bedrooms" v={lead.brief.bedrooms ? `${lead.brief.bedrooms}+` : "Not specified"} />
            <Fact k="Types" v={lead.brief.categories.map((c) => c[0].toUpperCase() + c.slice(1)).join(", ") || "Any"} />
            <Fact k="Areas" v={lead.brief.areas.length ? lead.brief.areas.map((a) => areaNameBySlug[a] ?? a).join(", ") : "Flexible"} />
          </dl>
        </Section>
      )}

      <Section title="Why this score">
        <ul className="flex flex-col gap-2">
          {factors.map((f) => (
            <li key={f.label} className="text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">{f.label}</span><span className="ledger-value">{f.points}/{f.max}</span></div>
              <div className="mt-1 h-1.5 bg-surface-muted"><div className="h-full bg-accent" style={{ width: `${(f.points / f.max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-caption-foreground">Every point comes from something the buyer stated. No hidden model.</p>
      </Section>

      {matches.length > 0 && (
        <Section title="Best matches in inventory">
          <ul className="flex flex-col gap-2">
            {matches.map((m) => (
              <li key={m.property.id} className="flex items-center justify-between gap-3 text-sm">
                <Link href={`/properties/${m.property.slug}`} className="min-w-0 truncate text-foreground hover:text-accent-strong">{m.property.title}</Link>
                <span className="ledger-value shrink-0 text-accent-strong">{m.score}%</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Viewings">
        {leadViewings.length === 0 && !booking && <p className="text-sm text-muted-foreground">No viewing yet.</p>}
        <ul className="flex flex-col gap-2">
          {leadViewings.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 text-sm">
              <span>{formatDateTime(v.scheduledAt)} · {properties.find((p) => p.id === v.propertyId)?.title ?? v.propertyId}</span>
              <ViewingStatusBadge status={v.status} />
            </li>
          ))}
        </ul>
        {booking ? (
          <div className="mt-4 flex flex-col gap-4 rounded-[var(--radius-md)] border border-border p-4">
            {bookable.length > 0 ? (
              <label className="block">
                <span className="ledger-label mb-1.5 block">Property</span>
                <select className={selectClass} value={bookingProperty} onChange={(e) => setBookingProperty(e.target.value)}>
                  <option value="">Select a property</option>
                  {bookable.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
            ) : (
              <p className="text-sm text-muted-foreground">This lead isn’t tied to a listing yet. Add a note or share matches first.</p>
            )}
            <ViewingPicker agentId={properties.find((p) => p.id === bookingProperty)?.agentId ?? lead.agentId} value={pick} onChange={setPick} />
            <div className="flex gap-2">
              <Button size="sm" onClick={confirmBooking} disabled={!pick.dateKey || !pick.slot || !bookingProperty}>Confirm viewing</Button>
              <Button size="sm" variant="ghost" onClick={() => setBooking(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          bookable.length > 0 && (
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setBooking(true)}>
              <CalendarPlus className="h-3.5 w-3.5" /> Book a viewing
            </Button>
          )
        )}
      </Section>

      <Section title="Next follow-up">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="datetime-local"
            aria-label="Next follow-up"
            className={`${selectClass} max-w-[16rem]`}
            value={lead.nextFollowUpAt ? toLocalInput(lead.nextFollowUpAt) : ""}
            onChange={(e) => dispatch(setFollowUp({ id: lead.id, at: e.target.value ? new Date(e.target.value).toISOString() : undefined, now: iso() }))}
          />
          {lead.nextFollowUpAt && <Button size="sm" variant="ghost" onClick={() => dispatch(setFollowUp({ id: lead.id, at: undefined, now: iso() }))}>Clear</Button>}
        </div>
      </Section>

      <Section title="Notes">
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!note.trim()) return;
            dispatch(addLeadNote({ id: lead.id, text: note, now: iso() }));
            setNote("");
          }}
        >
          <label className="sr-only" htmlFor="lead-note">Add a note</label>
          <textarea id="lead-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Add an internal note…" className="w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" />
          <Button type="submit" size="sm" variant="outline" className="self-start" disabled={!note.trim()}>Add note</Button>
        </form>
        <ul className="mt-3 flex flex-col gap-3">
          {lead.notes.map((n) => (
            <li key={n.id} className="border-l-2 border-accent pl-3 text-sm">
              <p className="text-foreground">{n.text}</p>
              <p className="text-xs text-muted-foreground">{n.author} · {formatDateTime(n.at)}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Activity">
        <ol className="flex flex-col gap-2 text-sm">
          {lead.activity.map((a) => (
            <li key={a.id} className="flex justify-between gap-3">
              <span className="text-muted-foreground">{a.text}</span>
              <span className="shrink-0 text-xs text-caption-foreground">{formatDateTime(a.at)}</span>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-5">
      <h3 className="ledger-label mb-3">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="text-foreground">{v}</dd>
    </div>
  );
}
