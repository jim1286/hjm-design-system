import { createContext, useContext } from "react";
import { Animated } from "react-native";
function createBodyPull() {
    const offsetY = new Animated.Value(0);
    const gate = new Animated.Value(0);
    /** How far the sheet follows this scroller's top overscroll: nothing while the gate is shut. */
    const pull = Animated.multiply(offsetY.interpolate({ inputRange: [-1, 0], outputRange: [1, 0], extrapolateRight: "clamp" }), gate);
    return { offsetY, gate, pull, pin: Animated.multiply(pull, -1), viewport: { height: 0 } };
}
/**
 * Lists shown together each have a pull of their own. With one for all, a list still gliding wrote its offset over that of
 * the list under the finger and shut its gate, and the sheet stayed (2026-12-24 review).
 *
 * The first scroller gets `own`, which the sheet's motion holds from the start: a sheet with one list, nearly every one,
 * never has its native nodes rebuilt. What a scroller leaves goes to the next, so there are never more than lists at once.
 */
export function createBodyPulls() {
    const own = createBodyPull();
    const free = [own], taken = new Map();
    return {
        own,
        /** The same one for the same scroller, however often it renders. */
        of(id) {
            const pull = taken.get(id) ?? free.pop() ?? createBodyPull();
            taken.set(id, pull);
            return pull;
        },
        release(id) {
            const pull = taken.get(id);
            if (pull && taken.delete(id))
                free.push(pull);
        },
    };
}
export const SheetBodyScrollContext = createContext(null);
export function useSheetBodyScroll() {
    return useContext(SheetBodyScrollContext);
}
/**
 * True where the nearest ground is a Sheet's body, so a scroller there is one the sheet's pull to dismiss answers to. An
 * overlay opened from the sheet ends it, unlike SheetScrollOwnershipContext, which only says whom a touch must hold.
 */
export const SheetBodyContext = createContext(false);
/** Present even below a scrollable Sheet: an inner input must prevent its outer body from dragging. */
export const SheetScrollOwnershipContext = createContext(null);
//# sourceMappingURL=sheet-body-scroll.js.map