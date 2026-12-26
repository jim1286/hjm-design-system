import { type RefObject } from "react";
export type MeasuredFrame = Readonly<{
    x: number;
    y: number;
    width: number;
    height: number;
}>;
/**
 * Width of the enclosing Grid cell. Child layout effects run before the parent's, so content measured in the first commit
 * still stands in a cell sized from the window; the cell then changes, but React skips children whose elements did not.
 * Reading this makes them render, and so measure, again (2026-12-23 review of the Grid fix).
 */
export declare const GridCellWidthContext: import("react").Context<number | null>;
/**
 * Reads a host's committed layout before it is painted. `onLayout` answers a frame or more later, so a layout that waits
 * for its own size shows the wrong arrangement first and then moves (2026-12-23 layout review; ScreenLayout's overlay
 * header already measured this way). While `pending`, it measures after every commit, because one measured size can
 * change the next. Callers end `pending` once `onLayout` has answered and keep `onLayout` for later changes: `measure`
 * includes ancestor transforms, so a value read mid-animation must not replace the layout's own.
 *
 * On iOS this holds only while nothing else in the same commit writes to a host (`setNativeProps`, or `setValue` on an
 * `Animated.Value` not yet on the native driver): such a write mounts the unmeasured tree. See `settleValue`.
 */
export declare function useMeasureBeforePaint(ref: RefObject<unknown>, pending: boolean | (() => boolean), onMeasure: (frame: MeasuredFrame) => void): void;
/**
 * Measures the room a parent gives, once per enclosing Grid cell width and until the returned function reports that
 * `onLayout` answered. Not after every commit: in a parent that follows its content, the content sized from one answer
 * changes the next, and rounding could shrink it commit after commit before anything is painted.
 */
export declare function useMeasureSlotBeforePaint(ref: RefObject<unknown>, enabled: boolean, onMeasure: (frame: MeasuredFrame) => void): () => void;
/**
 * For a measured size that also decides where the measured thing stands (a spacer as wide as the control across the row,
 * a menu placed by its own height). Layout rounds a size by where its edges fall, so the same 94.5px control is 94 or 95
 * as it moves; storing each answer moved it again, over 30 renders a second on an idle Android screen (2026-12-25).
 * A size within one device pixel of the held one is the held one.
 */
export declare function steadySize(held: number | null, next: number): number;
/**
 * Inner width of a container that sizes its own cells: `availableWidth`, else the measured width, else `null`. `settled`
 * is false while the width is only the pre-paint reading, which an unfinished ancestor or a transform can still change.
 * `onLayout` widths are kept even while `availableWidth` wins, because none is sent again when that prop is removed.
 * Pass `steadySize` as `settle` when the width moves the measured view itself.
 */
export declare function useContainerWidth(ref: RefObject<unknown>, availableWidth: number | undefined, settle?: (held: number, next: number) => number): {
    width: number | null;
    settled: boolean;
    onWidthLayout: (width: number) => void;
};
//# sourceMappingURL=use-measure-before-paint.d.ts.map