import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { hydrateAll, resetDemoData } from "../actions";
import type { BuyerBrief } from "@/types/inquiry";

interface EngagementState {
  views: Record<string, number>; // visits recorded in this browser, added on top of seed views
  recentlyViewed: string[];
  brief?: BuyerBrief;
  briefMatchIds?: string[];
}

const initialState: EngagementState = { views: {}, recentlyViewed: [] };

const engagementSlice = createSlice({
  name: "engagement",
  initialState,
  reducers: {
    recordView(state, a: PayloadAction<string>) {
      state.views[a.payload] = (state.views[a.payload] ?? 0) + 1;
      state.recentlyViewed = [a.payload, ...state.recentlyViewed.filter((id) => id !== a.payload)].slice(0, 8);
    },
    setBrief(state, a: PayloadAction<{ brief: BuyerBrief; matchIds: string[] }>) {
      state.brief = a.payload.brief;
      state.briefMatchIds = a.payload.matchIds;
    },
    clearBrief(state) {
      state.brief = undefined;
      state.briefMatchIds = undefined;
    },
  },
  extraReducers: (b) => {
    b.addCase(hydrateAll, (state, a) => {
      if (a.payload?.engagement) {
        state.views = a.payload.engagement.views;
        state.recentlyViewed = a.payload.engagement.recentlyViewed;
        state.brief = a.payload.engagement.brief;
        state.briefMatchIds = a.payload.engagement.briefMatchIds;
      }
    });
    b.addCase(resetDemoData, () => initialState);
  },
});

export const { recordView, setBrief, clearBrief } = engagementSlice.actions;
export default engagementSlice.reducer;
