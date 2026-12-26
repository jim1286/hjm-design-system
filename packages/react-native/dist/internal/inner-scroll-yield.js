import { useEffect, useRef, useState } from "react";
/** A scroller reports every frame while it moves; without an event for this long it has come to rest. */
const restAfterMs = 250;
/**
 * A scroller around another one leaves a touch alone while the inner one still glides. The scrolling body of a
 * screen, a sheet and a dialog spreads this.
 *
 * On iOS every scroll event lets the ScrollViews around it claim the responder, and RN's ScrollView answers with "a
 * finger is on me", not "I scrolled". A press on any other control of a sheet body was taken away by a time wheel that
 * was still turning: the button showed its pressed look and did nothing (2026-12-24 Choose Window 출발 시각). RN sets its
 * own answer after the caller's props, so the only say from outside is `disableScrollViewPanResponder`, read at each
 * question. The inner scroll starts before the finger reaches the next control, so the prop is in place by then. The
 * scroller's own scroll still claims the touch, which is what cancels a press that turned into a drag.
 * Android marks its scroll events `responderIgnoreScroll` and never asks.
 */
export function useInnerScrollYield() {
    const [yielding, setYielding] = useState(false);
    const rest = useRef(undefined);
    const scrolledAt = useRef(-Infinity);
    useEffect(() => () => clearTimeout(rest.current), []);
    return {
        disableScrollViewPanResponder: yielding,
        // A responder prop React Native reads from any host view, but its types omit it. The capture phase runs before the
        // question reaches this scroller, and it only looks: it never claims.
        onScrollShouldSetResponderCapture: (event) => {
            const now = performance.now();
            if (event.target === event.currentTarget) {
                scrolledAt.current = now;
                clearTimeout(rest.current);
                setYielding(false);
            }
            else if (now - scrolledAt.current > restAfterMs) {
                clearTimeout(rest.current);
                rest.current = setTimeout(() => setYielding(false), restAfterMs);
                setYielding(true);
            }
            return false;
        },
    };
}
//# sourceMappingURL=inner-scroll-yield.js.map