import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";
import { buildSeedCrm } from "@/data/seed-crm";
import { hydrateAll, resetDemoData } from "../actions";
import type { BuyerBrief, Lead, LeadPriority, LeadSource, LeadStatus, Viewing, ViewingStatus } from "@/types/inquiry";

interface CrmState {
  leads: Lead[];
  viewings: Viewing[];
  hydrated: boolean;
}

const initialState: CrmState = { leads: [], viewings: [], hydrated: false };

const log = (lead: Lead, text: string, at: string) => {
  lead.activity.unshift({ id: `act-${nanoid(6)}`, at, text });
};

const crmSlice = createSlice({
  name: "crm",
  initialState,
  reducers: {
    addLead: {
      reducer(state, action: PayloadAction<{ lead: Lead }>) {
        state.leads.unshift(action.payload.lead);
      },
      prepare(input: {
        propertyId?: string;
        agentId: string;
        customerName: string;
        customerPhone: string;
        message: string;
        source: LeadSource;
        priority: LeadPriority;
        brief?: BuyerBrief;
        matchedPropertyIds?: string[];
        now: string;
        mine?: boolean;
      }) {
        const lead: Lead = {
          id: `inq-${nanoid(6)}`,
          propertyId: input.propertyId,
          agentId: input.agentId,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          message: input.message || "No message provided.",
          status: "New",
          priority: input.priority,
          source: input.source,
          createdAt: input.now,
          brief: input.brief,
          matchedPropertyIds: input.matchedPropertyIds,
          notes: [],
          activity: [{ id: `act-${nanoid(6)}`, at: input.now, text: `Lead created via ${input.source}` }],
          mine: input.mine ?? true,
        };
        return { payload: { lead } };
      },
    },
    setLeadStatus(state, a: PayloadAction<{ id: string; status: LeadStatus; now: string }>) {
      const lead = state.leads.find((l) => l.id === a.payload.id);
      if (!lead || lead.status === a.payload.status) return;
      const from = lead.status;
      lead.status = a.payload.status;
      if (!lead.firstResponseAt && a.payload.status !== "New") {
        lead.firstResponseAt = a.payload.now;
        log(lead, "First response recorded", a.payload.now);
      }
      log(lead, `Status: ${from} → ${a.payload.status}`, a.payload.now);
    },
    setLeadPriority(state, a: PayloadAction<{ id: string; priority: LeadPriority; now: string }>) {
      const lead = state.leads.find((l) => l.id === a.payload.id);
      if (!lead || lead.priority === a.payload.priority) return;
      lead.priority = a.payload.priority;
      log(lead, `Priority set to ${a.payload.priority}`, a.payload.now);
    },
    addLeadNote(state, a: PayloadAction<{ id: string; text: string; now: string }>) {
      const lead = state.leads.find((l) => l.id === a.payload.id);
      if (!lead || !a.payload.text.trim()) return;
      lead.notes.unshift({ id: `note-${nanoid(6)}`, text: a.payload.text.trim(), at: a.payload.now, author: "You" });
      log(lead, "Note added", a.payload.now);
    },
    setFollowUp(state, a: PayloadAction<{ id: string; at?: string; now: string }>) {
      const lead = state.leads.find((l) => l.id === a.payload.id);
      if (!lead) return;
      lead.nextFollowUpAt = a.payload.at;
      log(lead, a.payload.at ? "Follow-up scheduled" : "Follow-up cleared", a.payload.now);
    },
    addViewing: {
      reducer(state, action: PayloadAction<{ viewing: Viewing }>) {
        const v = action.payload.viewing;
        state.viewings.unshift(v);
        const lead = state.leads.find((l) => l.id === v.leadId);
        if (lead) log(lead, `Viewing requested for ${v.scheduledAt.replace("T", " ").slice(0, 16)}`, v.createdAt);
      },
      prepare(input: Omit<Viewing, "id" | "status"> & { status?: ViewingStatus }) {
        return { payload: { viewing: { ...input, id: `vst-${nanoid(6)}`, status: input.status ?? "Pending" } as Viewing } };
      },
    },
    setViewingStatus(state, a: PayloadAction<{ id: string; status: ViewingStatus; now: string }>) {
      const v = state.viewings.find((x) => x.id === a.payload.id);
      if (!v) return;
      v.status = a.payload.status;
      const lead = state.leads.find((l) => l.id === v.leadId);
      if (lead) {
        log(lead, `Viewing ${a.payload.status.toLowerCase()}`, a.payload.now);
        if (a.payload.status === "Confirmed") {
          if (!lead.firstResponseAt) lead.firstResponseAt = a.payload.now;
          if (lead.status === "New" || lead.status === "Contacted") lead.status = "Viewing Scheduled";
        }
      }
    },
    rescheduleViewing(state, a: PayloadAction<{ id: string; scheduledAt: string; now: string }>) {
      const v = state.viewings.find((x) => x.id === a.payload.id);
      if (!v) return;
      v.scheduledAt = a.payload.scheduledAt;
      v.status = "Confirmed";
      const lead = state.leads.find((l) => l.id === v.leadId);
      if (lead) log(lead, `Viewing rescheduled to ${a.payload.scheduledAt.replace("T", " ").slice(0, 16)}`, a.payload.now);
    },
  },
  extraReducers: (b) => {
    b.addCase(hydrateAll, (state, a) => {
      if (a.payload?.crm) {
        state.leads = a.payload.crm.leads;
        state.viewings = a.payload.crm.viewings;
      } else {
        const seed = buildSeedCrm(Date.now());
        state.leads = seed.leads;
        state.viewings = seed.viewings;
      }
      state.hydrated = true;
    });
    b.addCase(resetDemoData, (state, a) => {
      const seed = buildSeedCrm(a.payload.now);
      state.leads = seed.leads;
      state.viewings = seed.viewings;
    });
  },
});

export const { addLead, setLeadStatus, setLeadPriority, addLeadNote, setFollowUp, addViewing, setViewingStatus, rescheduleViewing } = crmSlice.actions;
export default crmSlice.reducer;
