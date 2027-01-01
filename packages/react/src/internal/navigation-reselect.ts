"use client";

import { createContext, useContext, useEffect, useRef } from "react";

type Listener = () => void;
/** Who answers when the selected destination is pressed again; the last one mounted for a key does. */
export type NavigationReselectRegistry = Readonly<{ add(key: string, listener: Listener): () => void; reselect(key: string): void }>;

/** Set by BottomNavigationInsetProvider, the one region that already holds both the screens and their bar. */
export const NavigationReselectContext = createContext<NavigationReselectRegistry | null>(null);

export function createNavigationReselectRegistry(): NavigationReselectRegistry {
  const listeners = new Map<string, Listener[]>();
  return {
    add(key, listener) {
      listeners.set(key, [...listeners.get(key) ?? [], listener]);
      return () => { listeners.set(key, (listeners.get(key) ?? []).filter(other => other !== listener)); };
    },
    reselect(key) { listeners.get(key)?.at(-1)?.(); },
  };
}

/**
 * Runs when the selected BottomNavigation destination `navigationKey` is pressed again. ScreenLayout scrolls its own body
 * with its `navigationKey` prop; a `scroll="content"` list calls this to move itself. The key is given, not guessed: several
 * tab screens stay mounted and only the product knows which destination each belongs to.
 */
export function useBottomNavigationReselect(navigationKey: string | undefined, onReselect: () => void): void {
  const registry = useContext(NavigationReselectContext);
  const latest = useRef(onReselect);
  useEffect(() => { latest.current = onReselect; });
  useEffect(() => navigationKey === undefined ? undefined : registry?.add(navigationKey, () => latest.current()), [navigationKey, registry]);
}
