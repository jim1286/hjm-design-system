import { easing } from "@hjmds/design-contracts/foundations";
import { Animated } from "react-native";
export declare function motionCurve(name: keyof typeof easing): (time: number) => number;
type TimedStep = Readonly<{
    duration: number;
    easing: keyof typeof easing;
}>;
type PopupMotionSpec = Readonly<{
    enter: TimedStep & Readonly<{
        scaleFrom: number;
    }>;
    exit: TimedStep;
}>;
export type PopupMotion = Readonly<{
    /** Visibility, 0 to 1. */
    progress: Animated.Value;
    /** Grows from `scaleFrom` on entry only: a closing popup fades where it stands. */
    scale: Animated.Value;
    /** Back to hidden, for a fresh opening. */
    reset(): void;
    /** `scales: false` for an entry that already moves another way (Dialog `motionOrigin`). */
    enter(options?: Readonly<{
        scales?: boolean;
    }>): void;
    /** `done` runs only when the exit was not interrupted by another opening. */
    exit(done: () => void): void;
}>;
/** Entrance and exit shared by Dialog, AlertDialog, Menu and ContextMenu. Reopening midway continues from the current value. */
export declare function usePopupMotion(spec: PopupMotionSpec, reducedMotion: boolean): PopupMotion;
/**
 * Easing of a surface let go while moving: it leaves at the finger's speed instead of starting over. `slope` is that
 * speed in shares of the whole path per duration; a cubic Hermite stays monotonic up to 3.
 */
export declare function releaseEasing(slope: number): (time: number) => number;
/**
 * `usePopupMotion` for a popup without a dismissal session of its own: it stays presented until its exit has played.
 * `ready: false` holds the entrance back until the popup knows where it stands.
 */
export declare function usePresentedPopup(spec: PopupMotionSpec, visible: boolean, reducedMotion: boolean, ready?: boolean): Readonly<{
    presented: boolean;
    popup: PopupMotion;
}>;
/**
 * Outline of a floating panel: a thin line only where its shadow cannot separate it (resolveSurfaceEdge), except on the `elevated` surface, which is lighter than the page by itself.
 */
export declare function resolveOverlayEdgeWidth(content: Readonly<{
    borderWidth: number;
    darkBorderWidth: number;
}>, theme: "light" | "dark", shadowVisible: boolean, elevated?: boolean): number;
export {};
//# sourceMappingURL=overlay-motion.d.ts.map