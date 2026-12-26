/** `moved`: the screen shows another target, so there is nothing to come back to and refusing would strand the owner. */
export type OverlayLeaveDetail = Readonly<{
    moved?: true;
}>;
type OverlayGateInput = Readonly<{
    /** What the owner says, not what is on screen. */
    open: boolean;
    /** The overlay is a window even inside an OverlayRegion. */
    windowOnly?: boolean;
    /** The user cannot dismiss it: hidden without a word and shown again when its screen is back. */
    keeps?: boolean;
    /** Work is running: as `keeps`, and it is not asked to close before the work ends. */
    busy?: boolean;
    /** Ask the owner to close, with the overlay's own `programmatic` reason. Called at most once per departure, and again with `moved` when a covered
     *  screen changes its target. */
    notifyLeave: (detail: OverlayLeaveDetail) => void;
}>;
/**
 * Whether an overlay may be on screen, given the screen that declares it (overlay-scope.tsx). Decided while rendering,
 * so the commit that brings another screen to the front also takes the overlay's input away.
 *
 * `departed` compares against the target the overlay was last opened for, and keeps doing so after it has closed: a
 * choice still waiting for the exit must learn that the screen now shows something else.
 */
export declare function useOverlayGate({ open, windowOnly, keeps, busy, notifyLeave }: OverlayGateInput): {
    readonly shown: boolean;
    /** The screen shows another target than the one the overlay was opened for. */
    readonly moved: boolean;
    /** For the first line of an action: a touch that began before the screen changed still ends on the overlay. */
    readonly departedRef: import("react").RefObject<boolean>;
    readonly capture: () => () => boolean;
};
export {};
//# sourceMappingURL=overlay-gate.d.ts.map