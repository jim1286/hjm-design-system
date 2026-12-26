import { type ReactNode } from "react";
type Point = Readonly<{
    x: number;
    y: number;
}>;
export type OwnedTouchProps = Readonly<{
    disabled: boolean;
    onDown: (at: Point) => void;
    onMove: (at: Point) => void;
    /** Once a touch. `lifted` is false when it was taken away: a call, a second finger, `disabled` meanwhile. */
    onEnd: (end: Readonly<{
        lifted: boolean;
    }>) => void;
    /** One native host View. */
    children: ReactNode;
}>;
/**
 * One finger that belongs to this area from its first move. A JS responder is not enough: an iOS scroll view keeps its own
 * pan under one (overlays.tsx, 26.5 simulator), so a page or sheet moved under a drawing, and in a browser the scroll took
 * the touch and nothing was drawn (Utilverse 그림일기, 2026-12-22). A pan recognizer that starts at 0 pt begins before the
 * scroll view's (about 10 pt), which then cannot. The root is its own because Android delivers no gesture inside a Modal
 * without one; nested in the app's root it does nothing.
 */
export declare function OwnedTouch({ disabled, onDown, onMove, onEnd, children }: OwnedTouchProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=owned-touch.d.ts.map