import { useLayoutEffect, type RefObject } from "react";

export type MeasuredFrame = Readonly<{ x: number; y: number; width: number; height: number }>;
type Measurable = Readonly<{ measure?: (callback: (x: number, y: number, width: number, height: number) => void) => void }>;

/**
 * Reads a host's committed layout before it is painted. `onLayout` answers a frame or more later, so a layout that waits
 * for its own size shows the wrong arrangement first and then moves (2026-12-23 layout review; ScreenLayout's overlay
 * header already measured this way). While `pending`, it measures after every commit, because one measured size can
 * change the next. Callers end `pending` once `onLayout` has answered and keep `onLayout` for later changes: `measure`
 * includes ancestor transforms, so a value read mid-animation must not replace the layout's own.
 */
export function useMeasureBeforePaint(ref: RefObject<unknown>, pending: boolean | (() => boolean), onMeasure: (frame: MeasuredFrame) => void): void {
  // No dependencies on purpose: see "after every commit" above.
  useLayoutEffect(() => {
    if (!(typeof pending === "function" ? pending() : pending)) return;
    (ref.current as Measurable | null)?.measure?.((x, y, width, height) => {
      // A hidden parent answers 0; onLayout reports the real size when it is shown.
      if (width > 0) onMeasure({ x, y, width, height });
    });
  });
}
