"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BD_PHONE_REGEX } from "@/lib/schemas";
import { useBuyerActions } from "@/lib/crm/use-buyer-actions";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phone: z.string().trim().regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi phone number"),
  preferredDate: z.string().optional(),
  message: z.string().trim().max(500, "Keep your message under 500 characters").optional(),
});
type Values = z.infer<typeof schema>;

export function SiteVisitForm({ projectName }: { projectName: string }) {
  const actions = useBuyerActions();
  const [done, setDone] = React.useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(v: Values) {
    await new Promise((r) => setTimeout(r, 300));
    actions.submitProjectInquiry({ projectName, name: v.name, phone: v.phone, preferredDate: v.preferredDate, message: v.message });
    toast.success("Request received", { description: `An advisor will confirm your visit to ${projectName}.` });
    setDone(true);
  }

  if (done) {
    return (
      <div className="border border-border/70 bg-surface p-8 text-center" role="status">
        <p className="font-display text-xl text-foreground">Request received</p>
        <p className="mt-2 text-sm text-muted-foreground">An advisor will call you to confirm your visit to {projectName}.</p>
        <Button asChild variant="outline" size="sm" className="mt-5"><Link href="/customer/requests">Track my requests</Link></Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Full name" error={errors.name?.message} className="sm:col-span-2"><Input autoComplete="name" className="h-11 rounded-none bg-transparent" {...register("name")} /></Field>
      <Field label="Phone number" error={errors.phone?.message}><Input type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="h-11 rounded-none bg-transparent" {...register("phone")} /></Field>
      <Field label="Preferred date (optional)"><Input type="date" min={new Date().toISOString().slice(0, 10)} className="h-11 rounded-none bg-transparent" {...register("preferredDate")} /></Field>
      <Field label="Message (optional)" error={errors.message?.message} className="sm:col-span-2">
        <textarea rows={3} placeholder="Any specific unit or floor you’d like to see?" className="w-full rounded-none border border-border bg-transparent p-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-none" {...register("message")} />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="h-12 rounded-none px-8 sm:col-span-2 sm:w-fit">{isSubmitting ? "Sending…" : "Schedule a private site visit"}</Button>
    </form>
  );
}

function Field({ label, error, className, children }: { label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={className}>
      <span className="mb-2 block text-sm font-medium text-foreground">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1.5 block text-xs text-danger">{error}</span>}
    </label>
  );
}
