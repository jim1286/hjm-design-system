import { type TransitionRect } from "@hjmds/design-contracts/content-transition";
/**
 * `dialog` and `menu` grow from their recipe scale (menus out of the corner that touches their control: the stylesheet
 * sets `transform-origin` from `data-placement` / `data-align`). `sheet` slides in from the edge named by `edge` and
 * stays opaque; only its scrim fades. `fade` is for surfaces that fill the viewport.
 */
export type OverlayMotionKind = "dialog" | "menu" | "tooltip" | "sheet" | "fade";
export type OverlayEdge = "bottom" | "start" | "end";
type OverlayMotionOptions = Readonly<{
    kind?: OverlayMotionKind;
    edge?: OverlayEdge;
    /** Measured bounds the surface expands from, instead of its recipe scale. */
    origin?: TransitionRect | undefined;
    /** Provider preference; the OS preference applies when undefined. */
    reduced?: boolean | undefined;
    /** False until an anchored surface has its final position: measured earlier, it would fly in from (0, 0). */
    ready?: boolean;
}>;
/**
 * One transition for every overlay. The real subtree stays mounted through its exit and nothing else about the overlay
 * waits for it: owners release focus, inertness and dismissal from `open`, and unmount from `visible`.
 * An interrupted transition continues from where the surface stands; a finished one can never settle a reopened cycle.
 */
export declare function useOverlayMotion(open: boolean, { kind, edge, origin, reduced, ready }?: OverlayMotionOptions): {
    visible: boolean;
    setNode: import("react").Dispatch<import("react").SetStateAction<HTMLElement | null>>;
    scrimRef: import("react").RefObject<HTMLDivElement | null>;
    drag: {
        /**
         * Follows the finger, `distance` px toward the bottom edge since it took hold, the scrim fading with the covered
         * height. Past the open height a bottom sheet only gives a little. Returns how far the sheet is from rest.
         */
        move(distance: number): number;
        /** Hands the finger's speed to the exit that is about to start. */
        release(velocity: number): void;
        /** Returns to rest on the sheet spring from where the finger let go, at the speed it had. */
        settle(velocity: number): void;
        /** Drops a drag without motion (the sheet became busy or closed another way). */
        cancel: () => void;
    };
};
/** What a surface gets while it is only finishing its exit: out of the accessibility tree, focus order and hit testing. */
export declare function exitingProps(open: boolean): {
    readonly inert: true | undefined;
    readonly "aria-hidden": true | undefined;
};
/** Owners often clear the data an overlay shows in the same update that closes it; its exit keeps the last open content. */
export declare function useRetained<Value>(open: boolean, value: Value): Value;
export {};
//# sourceMappingURL=overlay-origin-motion.d.ts.map