"use client";

import * as React from "react";
import { useStore } from "react-redux";
import type { RootState } from "@/redux/store";
import { useAppDispatch } from "@/redux/hooks";
import { addLead, addLeadNote, addViewing } from "@/redux/slices/crmSlice";
import { agents } from "@/data/agents";
import { scoreLead, suggestedPriority } from "./scoring";
import { isSlotTaken } from "./viewing-slots";
import type { BuyerBrief, Lead, LeadSource } from "@/types/inquiry";

const OPEN = (l: Lead) => l.status !== "Won" && l.status !== "Lost";
const clean = (phone: string) => phone.replace(/[\s-]/g, "");

/** Mirrors what a backend endpoint would do: create-or-merge a lead, never double-book a slot. */
export function useBuyerActions() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();

  return React.useMemo(() => {
    const state = () => store.getState();

    function findOpenLead(phone: string, propertyId?: string) {
      return state().crm.leads.find((l) => OPEN(l) && clean(l.customerPhone) === clean(phone) && (!propertyId || l.propertyId === propertyId));
    }

    function createLead(args: {
      name: string; phone: string; message: string; propertyId?: string; agentId?: string;
      source: LeadSource; brief?: BuyerBrief; matchedPropertyIds?: string[];
    }): string {
      const now = new Date().toISOString();
      const draft: Lead = {
        id: "draft", customerName: args.name, customerPhone: clean(args.phone), message: args.message,
        propertyId: args.propertyId, agentId: args.agentId ?? agents[0].id, status: "New", priority: "Medium",
        source: args.source, createdAt: now, brief: args.brief, notes: [], activity: [],
      };
      const priority = suggestedPriority(scoreLead(draft, state().crm.viewings).tier);
      const action = addLead({
        propertyId: args.propertyId, agentId: draft.agentId, customerName: args.name, customerPhone: clean(args.phone),
        message: args.message, source: args.source, priority, brief: args.brief, matchedPropertyIds: args.matchedPropertyIds, now,
      });
      dispatch(action);
      return action.payload.lead.id;
    }

    return {
      submitInquiry(i: { propertyId: string; agentId: string; name: string; phone: string; message: string }) {
        const existing = findOpenLead(i.phone, i.propertyId);
        if (existing) {
          if (i.message.trim()) dispatch(addLeadNote({ id: existing.id, text: `Buyer wrote again: “${i.message.trim()}”`, now: new Date().toISOString() }));
          return { leadId: existing.id, merged: true };
        }
        return { leadId: createLead({ name: i.name, phone: i.phone, message: i.message, propertyId: i.propertyId, agentId: i.agentId, source: "Website" }), merged: false };
      },

      requestViewing(v: { propertyId: string; agentId: string; name: string; phone: string; scheduledAt: string }) {
        if (isSlotTaken(state().crm.viewings, v.agentId, v.scheduledAt)) {
          return { error: "That time was just taken. Please choose another slot." } as const;
        }
        const existing = findOpenLead(v.phone, v.propertyId);
        const leadId = existing?.id ?? createLead({ name: v.name, phone: v.phone, message: "Requested a viewing.", propertyId: v.propertyId, agentId: v.agentId, source: "Website" });
        const action = addViewing({
          leadId, propertyId: v.propertyId, agentId: v.agentId, customerName: v.name, customerPhone: clean(v.phone),
          scheduledAt: v.scheduledAt, createdAt: new Date().toISOString(), mine: true,
        });
        dispatch(action);
        return { leadId, viewingId: action.payload.viewing.id, merged: Boolean(existing) } as const;
      },

      submitProjectInquiry(i: { projectName: string; name: string; phone: string; preferredDate?: string; message?: string }) {
        const text = `Project: ${i.projectName}. Asked for a private site visit${i.preferredDate ? ` around ${i.preferredDate}` : ""}.${i.message?.trim() ? ` ${i.message.trim()}` : ""}`;
        return { leadId: createLead({ name: i.name, phone: i.phone, message: text, source: "Website" }) };
      },

      submitBrief(b: { brief: BuyerBrief; name: string; phone: string; matchedPropertyIds: string[]; agentId?: string }) {
        const existing = findOpenLead(b.phone);
        const note = `Updated brief via Buyer Match (${b.brief.purpose === "Sale" ? "buy" : "rent"}, ${b.brief.timeline.toLowerCase()}, ${b.brief.financing.toLowerCase()}).`;
        if (existing && existing.source === "Buyer Match") {
          dispatch(addLeadNote({ id: existing.id, text: note, now: new Date().toISOString() }));
          return { leadId: existing.id, merged: true };
        }
        return {
          leadId: createLead({
            name: b.name, phone: b.phone, source: "Buyer Match", brief: b.brief, matchedPropertyIds: b.matchedPropertyIds, agentId: b.agentId,
            message: `Shared a buyer brief — looking to ${b.brief.purpose === "Sale" ? "buy" : "rent"} within ${b.brief.timeline.toLowerCase()}.`,
          }),
          merged: false,
        };
      },
    };
  }, [dispatch, store]);
}
