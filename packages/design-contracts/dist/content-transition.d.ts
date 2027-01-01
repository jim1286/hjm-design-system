export type ContentTransitionPreset = "fade" | "rise" | "slide" | "scale";
/** Small local travel preserves context; these are presentation values, never
 * gesture activation thresholds. Retain the existing geometry for compatibility. */
export declare const contentTransitionMotion: {
    readonly rise: 12;
    readonly slide: 16;
    readonly scale: 0.96;
    readonly icon: 0.8;
};
/** Bounded travel keeps decorative motion close to the destination.
 * Single-subtree recipes: preserve wrapping, focus and accessible content. */
export declare function resolveContentTransition(preset?: ContentTransitionPreset, direction?: "ltr" | "rtl", travelDirection?: "forward" | "backward"): {
    opacity: number;
    translateX: number;
    translateY: number;
    scale: number;
};
/**
 * ContentTransition `preset="stamp"`: the content comes down on its place and stops dead, as a postmark or a seal does. It
 * is not a `ContentTransitionPreset`: a design profile must not choose it for every content change, only the product for a
 * moment it confirms. Numbers from Diairy's stampThump (1.35, -12deg, 320 ms); Unairplane's stamp falls from 2 after 120 ms.
 * It is solid at 62.5% of the way down, before it lands.
 */
export declare const stampTransition: {
    readonly fromScale: 1.35;
    readonly tiltDeg: -12;
    readonly duration: 320;
    readonly easing: "exit";
    readonly solidAt: 0.625;
};
export type StampTransitionOptions = Readonly<{
    /** Size it comes down from, above 1. Default 1.35. */
    fromScale?: number;
    /** Turn it comes down with, in degrees. Default -12. */
    tiltDeg?: number;
    /** Wait before it comes down, out of sight (a page still opening). Default 0. */
    delayMs?: number;
}>;
export declare function resolveStampTransition(options?: StampTransitionOptions): Readonly<{
    fromScale: number;
    tiltDeg: number;
    delayMs: number;
}>;
/** Both rectangles must be measured in the same physical viewport coordinates.
 * Router shared-element IDs are not a substitute for a local overlay's geometry. */
export type TransitionRect = Readonly<{
    x: number;
    y: number;
    width: number;
    height: number;
}>;
/** Invert the destination around its center so it starts at the trigger bounds.
 * A renderer interpolates this transform to identity and owns cancellation,
 * measurement freshness, presence and focus; this resolver never clones content. */
export declare function resolveOriginTransition(origin: TransitionRect | null | undefined, destination: TransitionRect | null | undefined, reducedMotion?: boolean): Readonly<{
    translateX: number;
    translateY: number;
    scaleX: number;
    scaleY: number;
}> | null;
/**
 * RevealText (2026-12-13 Utilverse round 17: a draw result — lunch menu, team pick — appeared at once, with nothing to
 * say "this was drawn"). Candidate texts flicker in place, slowing, and the result lands. The flicker intervals grow from
 * `stagger.step` (40) to `motion.fast` (120) on a quadratic curve over `steps` frames, so the slowing reads before the
 * stop (≈ 0.6 s in all). A draw is the "가끔" row of motion.md's frequency rule (a user action now and then, not a tick),
so it must not run on every keystroke or timer tick; the result then settles from
 * `contentTransitionMotion.scale` over `motion.fast` with the enter curve. Reduced motion shows the result at once.
 */
export declare const revealTextMotion: {
    readonly steps: 8;
    readonly firstIntervalMs: 40;
    readonly lastIntervalMs: 120;
    readonly settleMs: 120;
};
/** How long each flicker frame stays, in order: `firstIntervalMs` growing to `lastIntervalMs`. */
export declare function resolveRevealIntervals(frameCount?: number): number[];
/**
 * The texts shown before `value` lands, in order (the product shuffles `candidates` when the order should vary). Never
 * the same text twice in a row and never `value` last, so the landing is a visible change. Empty when no candidate
 * differs from `value`: there is nothing to flicker through.
 */
export declare function resolveRevealFrames(candidates: readonly string[], value: string, steps?: number): string[];
//# sourceMappingURL=content-transition.d.ts.map