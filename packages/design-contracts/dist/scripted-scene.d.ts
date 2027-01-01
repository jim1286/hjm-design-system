export declare const scriptedSceneRecipe: {
    /** An overlay covers the screen, and uncovers it again, over this long (opacity only). */
    readonly coverMs: 240;
    readonly reducedCoverMs: 120;
    /** Reduced motion: how long the settled picture stays (PassPrinter: 1,300 to read plus its 240 to open). */
    readonly holdMs: 1540;
};
/**
 * How far `t` is through `from`..`to`, held to 0..1. Any unit: milliseconds of a scene, or a progress of 0..1. With `to`
 * before `from` it runs from 1 down to 0.
 */
export declare function sceneSeg(t: number, from: number, to: number): number;
/** Up and back down once over `from`..`to`: 0 at both ends, 1 in the middle. */
export declare function sceneBump(t: number, from: number, to: number): number;
/** Ease-out that runs a little past 1 and settles back on it. */
export declare function sceneOvershoot(p: number): number;
/** Parallel lists in time order: plain arrays, so the UI thread can hold them. */
export type SceneScript = Readonly<{
    durationMs: number;
    names: readonly string[];
    times: readonly number[];
}>;
/** Checks the beat table once, before the clock starts. */
export declare function resolveSceneScript(input: Readonly<{
    durationMs: number;
    beats?: Readonly<Record<string, number>> | undefined;
}>): SceneScript;
/** Beats the clock passed moving from `before` (exclusive) to `now` (inclusive), in order. A slow frame can pass several. */
export declare function sceneBeatsBetween(script: SceneScript, before: number, now: number): string[];
//# sourceMappingURL=scripted-scene.d.ts.map