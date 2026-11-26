"use client";

import * as React from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "./store";
import { hydrateAll } from "./actions";
import { loadPersisted, savePersisted } from "./persist";

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  const [store] = React.useState<AppStore>(() => makeStore());

  React.useEffect(() => {
    // Hydrate after mount so server and first client render match exactly.
    store.dispatch(hydrateAll(loadPersisted()));

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = store.subscribe(() => {
      if (!store.getState().crm.hydrated) return;
      clearTimeout(timer);
      timer = setTimeout(() => savePersisted(store.getState()), 120);
    });

    // Never lose an action made just before the tab is closed or navigated away.
    const flush = () => {
      if (store.getState().crm.hydrated) savePersisted(store.getState());
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());

    // Keep tabs in sync (e.g. buyer submits in one tab, advisor desk open in another).
    const onStorage = (e: StorageEvent) => {
      if (e.key === "listeasy:demo-db" && e.newValue) store.dispatch(hydrateAll(loadPersisted()));
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pagehide", flush);
      unsubscribe();
      clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
