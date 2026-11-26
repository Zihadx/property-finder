import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { hydrateAll, resetDemoData } from "../actions";
import type { Property } from "@/types/property";

interface InventoryState {
  created: Property[];
  overrides: Record<string, Partial<Property>>;
  archived: string[];
}

const initialState: InventoryState = { created: [], overrides: {}, archived: [] };

const inventorySlice = createSlice({
  name: "inventory",
  initialState,
  reducers: {
    createProperty(state, a: PayloadAction<Property>) {
      state.created.unshift(a.payload);
    },
    updateProperty(state, a: PayloadAction<{ id: string; patch: Partial<Property> }>) {
      const idx = state.created.findIndex((p) => p.id === a.payload.id);
      if (idx >= 0) state.created[idx] = { ...state.created[idx], ...a.payload.patch };
      else state.overrides[a.payload.id] = { ...state.overrides[a.payload.id], ...a.payload.patch };
    },
    archiveProperty(state, a: PayloadAction<string>) {
      if (!state.archived.includes(a.payload)) state.archived.push(a.payload);
    },
    restoreProperty(state, a: PayloadAction<string>) {
      state.archived = state.archived.filter((id) => id !== a.payload);
    },
  },
  extraReducers: (b) => {
    b.addCase(hydrateAll, (state, a) => {
      if (a.payload?.inventory) {
        state.created = a.payload.inventory.created;
        state.overrides = a.payload.inventory.overrides;
        state.archived = a.payload.inventory.archived;
      }
    });
    b.addCase(resetDemoData, () => initialState);
  },
});

export const { createProperty, updateProperty, archiveProperty, restoreProperty } = inventorySlice.actions;
export default inventorySlice.reducer;
