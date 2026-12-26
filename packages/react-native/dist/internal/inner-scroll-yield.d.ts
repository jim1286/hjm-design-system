import type { GestureResponderEvent } from "react-native";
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
export declare function useInnerScrollYield(): {
    disableScrollViewPanResponder: boolean;
    onScrollShouldSetResponderCapture: (event: GestureResponderEvent) => boolean;
};
//# sourceMappingURL=inner-scroll-yield.d.ts.map