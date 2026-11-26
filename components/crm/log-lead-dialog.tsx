"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppDispatch } from "@/redux/hooks";
import { addLead } from "@/redux/slices/crmSlice";
import { useInventory } from "@/lib/inventory";
import { agents } from "@/data/agents";
import { BD_PHONE_REGEX } from "@/lib/schemas";
import type { LeadSource } from "@/types/inquiry";

const schema = z.object({
  name: z.string().trim().min(2, "Enter the person’s name"),
  phone: z.string().trim().regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi phone number"),
  source: z.enum(["Facebook", "WhatsApp", "Referral", "Walk-in", "Website"]),
  propertyId: z.string().optional(),
  message: z.string().trim().max(500).optional(),
});
type Values = z.infer<typeof schema>;

const selectClass = "h-11 w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/** Leads arrive by phone, walk-in and chat — logging them here keeps everything in one place. */
export function LogLeadDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: (id: string) => void }) {
  const dispatch = useAppDispatch();
  const { properties } = useInventory();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { source: "WhatsApp" } });

  function onSubmit(v: Values) {
    const property = properties.find((p) => p.id === v.propertyId);
    const action = addLead({
      propertyId: property?.id,
      agentId: property?.agentId ?? agents[0].id,
      customerName: v.name,
      customerPhone: v.phone.replace(/[\s-]/g, ""),
      message: v.message ?? "",
      source: v.source as LeadSource,
      priority: "Medium",
      now: new Date().toISOString(),
      mine: false,
    });
    dispatch(action);
    toast.success("Lead logged", { description: `${v.name} added to the desk.` });
    onCreated?.(action.payload.lead.id);
    reset({ source: "WhatsApp" });
    onClose();
  }

  return (
    <Dialog open={open} onClose={onClose} title="Log a lead">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 p-5" noValidate>
        <Field label="Name" error={errors.name?.message}><Input {...register("name")} autoComplete="off" /></Field>
        <Field label="Phone" error={errors.phone?.message}><Input {...register("phone")} inputMode="tel" placeholder="01XXXXXXXXX" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Channel"><select {...register("source")} className={selectClass}>{["WhatsApp", "Facebook", "Walk-in", "Referral", "Website"].map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Listing (optional)"><select {...register("propertyId")} className={selectClass}><option value="">—</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
        </div>
        <Field label="What did they ask?"><textarea {...register("message")} rows={3} className="w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></Field>
        <Button type="submit">Add to desk</Button>
      </form>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="ledger-label mb-1.5 block">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}
