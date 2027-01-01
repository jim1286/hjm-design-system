"use client";
import { createContext, useContext, useEffect, useRef } from "react";
/** Set by BottomNavigationInsetProvider, the one region that already holds both the screens and their bar. */
export const NavigationReselectContext = createContext(null);
export function createNavigationReselectRegistry() {
    const listeners = new Map();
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
export function useBottomNavigationReselect(navigationKey, onReselect) {
    const registry = useContext(NavigationReselectContext);
    const latest = useRef(onReselect);
    useEffect(() => { latest.current = onReselect; });
    useEffect(() => navigationKey === undefined ? undefined : registry?.add(navigationKey, () => latest.current()), [navigationKey, registry]);
}
//# sourceMappingURL=navigation-reselect.js.map