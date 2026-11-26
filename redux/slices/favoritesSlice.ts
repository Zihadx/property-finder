import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { hydrateAll } from "../actions";

interface FavoritesState {
  propertyIds: string[];
}

const initialState: FavoritesState = {
  propertyIds: [],
};

const favoritesSlice = createSlice({
  name: "favorites",
  initialState,
  reducers: {
    toggleFavorite(state, action: PayloadAction<string>) {
      const id = action.payload;
      state.propertyIds = state.propertyIds.includes(id)
        ? state.propertyIds.filter((existing) => existing !== id)
        : [...state.propertyIds, id];
    },
    clearFavorites(state) {
      state.propertyIds = [];
    },
  },
  extraReducers: (b) => {
    b.addCase(hydrateAll, (state, a) => {
      const ids = a.payload?.favorites;
      if (Array.isArray(ids)) state.propertyIds = ids;
    });
  },
});

export const { toggleFavorite, clearFavorites } = favoritesSlice.actions;
export default favoritesSlice.reducer;
