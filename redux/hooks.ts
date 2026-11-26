"use client";

import * as React from "react";
import { useDispatch, useSelector } from "react-redux";
import { makeStore, type AppDispatch, type RootState } from "./store";
import { useMounted } from "@/lib/use-mounted";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

let initialState: RootState | undefined;
const getInitialState = () => (initialState ??= makeStore().getState());

/**
 * Hydration-safe selector.
 *
 * Persisted browser state (favourites, leads, inventory edits…) is loaded after
 * mount, but React may hydrate a Suspense boundary *later* than that. If a
 * component read the live store during that render it could disagree with the
 * server HTML (React error #418). So during the hydration render this returns
 * the selector applied to the pristine initial state — exactly what the server
 * rendered — and switches to the live store right after, in the same commit.
 */
export function useAppSelector<T>(selector: (state: RootState) => T): T {
  const mounted = useMounted();
  const live = useSelector(selector);
  const initial = React.useMemo(() => selector(getInitialState()), [selector]);
  return mounted ? live : initial;
}
