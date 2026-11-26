import { configureStore } from "@reduxjs/toolkit";
import favoritesReducer from "./slices/favoritesSlice";
import compareReducer from "./slices/compareSlice";
import filtersReducer from "./slices/filtersSlice";
import crmReducer from "./slices/crmSlice";
import inventoryReducer from "./slices/inventorySlice";
import engagementReducer from "./slices/engagementSlice";

export function makeStore() {
  return configureStore({
    reducer: {
      favorites: favoritesReducer,
      compare: compareReducer,
      filters: filtersReducer,
      crm: crmReducer,
      inventory: inventoryReducer,
      engagement: engagementReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
