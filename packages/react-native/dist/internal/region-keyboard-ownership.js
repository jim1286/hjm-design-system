import { createContext } from "react";
export const RegionKeyboardOwnershipContext = createContext(null);
/**
 * The store a region provides: its focus events set it, layouts inside read it at each keyboard event. `holds` says
 * whether the field that claimed the keyboard still has focus; a claim whose field lost focus without a blur event
 * (below) owns nothing.
 */
export function createRegionKeyboardOwnership(holds) {
    let focused = false;
    const listeners = new Set();
    return {
        owns: () => focused && holds(),
        subscribe(listener) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        set(next) {
            // Every claim is told, not only a change of the flag: the flag stays set under a claim that no longer holds, and
            // the field focused next must still reach the layouts waiting for the region to take the keyboard.
            if (!next && !focused)
                return;
            focused = next;
            for (const listener of [...listeners])
                listener();
        },
    };
}
//# sourceMappingURL=region-keyboard-ownership.js.map