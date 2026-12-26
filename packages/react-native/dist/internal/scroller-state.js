import { useState } from "react";
/**
 * What a part remembers about the scroller in `scroll`: its offset and whatever was worked out from it. The part can
 * outlive its scroller (a Sheet closes and opens again, a row wraps and scrolls again), and a new one starts at 0 without
 * a scroll event to say so. Kept in plain refs, the last scroller's offset went on counting for the next (2026-12-24
 * review: a sheet closed further down and opened again scrolled to its end when the phone was turned).
 *
 * Read through the returned function, never held on to. It compares instances instead of watching the ref, because one and
 * the same scroller is attached more than once: Animated hands its ref over anew on a render, and an Activity shown again
 * attaches what it had hidden, offset and all.
 */
export function useScrollerState(scroll, initial) {
    const [read] = useState(() => {
        let of = null, state = initial();
        return () => {
            const now = scroll.current;
            if (now !== null && now !== of) {
                of = now;
                state = initial();
            }
            return state;
        };
    });
    return read;
}
//# sourceMappingURL=scroller-state.js.map