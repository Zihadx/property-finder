"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BD_PHONE_REGEX } from "@/lib/schemas";
import { ViewingPicker, type PickerValue } from "@/components/crm/viewing-picker";
import { useBuyerActions } from "@/lib/crm/use-buyer-actions";
import { formatSlotLabel, slotToIso } from "@/lib/crm/time";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phone: z.string().trim().regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi phone number"),
});
type Values = z.infer<typeof schema>;

export function SiteVisitDialog({
  open,
  onClose,
  propertyTitle,
  propertyId,
  agentId,
}: {
  open: boolean;
  onClose: () => void;
  propertyTitle: string;
  propertyId: string;
  agentId: string;
}) {
  const actions = useBuyerActions();
  const [pick, setPick] = React.useState<PickerValue>({});
  const [slotError, setSlotError] = React.useState<string>();
  const [done, setDone] = React.useState<{ name: string; when: string } | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), mode: "onBlur" });

  async function onSubmit(values: Values) {
    if (!pick.dateKey || !pick.slot) {
      setSlotError("Choose a day and a time.");
      return;
    }
    setSlotError(undefined);
    await new Promise((r) => setTimeout(r, 300));
    const res = actions.requestViewing({ propertyId, agentId, name: values.name, phone: values.phone, scheduledAt: slotToIso(pick.dateKey, pick.slot) });
    if ("error" in res) {
      setSlotError(res.error);
      setPick({ dateKey: pick.dateKey });
      return;
    }
    const when = `${new Date(`${pick.dateKey}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} at ${formatSlotLabel(pick.slot)}`;
    toast.success("Viewing requested", { description: when });
    setDone({ name: values.name, when });
  }

  function handleClose() {
    onClose();
    setTimeout(() => {
      reset();
      setDone(null);
      setPick({});
      setSlotError(undefined);
    }, 200);
  }

  return (
    <Dialog open={open} onClose={handleClose} title="Book a viewing">
      {done ? (
        <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
          <CheckCircle2 className="h-10 w-10 text-secondary" strokeWidth={1.5} />
          <p className="font-display text-lg text-foreground">Request received</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Thanks, {done.name.split(" ")[0]}. You asked for <span className="text-foreground">{done.when}</span>. The slot is held and the advisor will confirm it — you can watch the status below.
          </p>
          <div className="mt-2 flex gap-3">
            <Button asChild size="sm" variant="outline" onClick={handleClose}><Link href="/customer/requests">Track status</Link></Button>
            <Button size="sm" onClick={handleClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 p-5" noValidate>
          <p className="text-sm text-muted-foreground">
            Viewing of <span className="text-foreground">{propertyTitle}</span>. Open times are live — taken slots are greyed out.
          </p>
          <ViewingPicker agentId={agentId} value={pick} onChange={(v) => { setPick(v); setSlotError(undefined); }} />
          {slotError && <p role="alert" className="text-xs text-danger">{slotError}</p>}

          <label className="block">
            <span className="ledger-label mb-2 block">Full name</span>
            <Input placeholder="Your name" autoComplete="name" {...register("name")} />
            {errors.name && <p role="alert" className="mt-1.5 text-xs text-danger">{errors.name.message}</p>}
          </label>
          <label className="block">
            <span className="ledger-label mb-2 block">Phone number</span>
            <Input placeholder="01XXXXXXXXX" inputMode="tel" autoComplete="tel" {...register("phone")} />
            {errors.phone && <p role="alert" className="mt-1.5 text-xs text-danger">{errors.phone.message}</p>}
          </label>

          <Button type="submit" disabled={isSubmitting} className="mt-1">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isSubmitting ? "Requesting…" : "Request this time"}
          </Button>
        </form>
      )}
    </Dialog>
  );
}
