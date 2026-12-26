import { easing, spring } from "@hjmds/design-contracts/foundations";
/** Reads the OS preference; a provider's `reducedMotion` wins where there is one. */
export declare function readReducedMotion(): boolean;
export declare function subscribeReducedMotion(listener: () => void): () => void;
export type EasingName = keyof typeof easing;
export declare function cssEasing(name: EasingName): string;
/** WAAPI timing of a named spring. `animate()` throws on an easing it cannot parse, so older engines get the enter curve. */
export declare function springTiming(name: keyof typeof spring): {
    duration: number;
    easing: string;
};
/** Listens once per page for what the user last used. Overlays call it on mount, before anything can open them. */
export declare function trackInputKind(): void;
/** Motion explains where a pointer's result came from; a keyboard user repeats actions and only waits for it. */
export declare function startedByKeyboard(): boolean;
/** Speed of a drag over its last moments, in px/ms: a finger that stops before letting go has none. */
export declare function createVelocityTracker(): {
    reset(): void;
    add(position: number, at: number): void;
    velocity(at: number): number;
};
//# sourceMappingURL=motion.d.ts.map