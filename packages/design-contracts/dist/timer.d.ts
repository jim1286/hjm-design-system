import { type ProgressTone } from "./progress-recipe.js";
export type TimerStatus = "idle" | "running" | "paused" | "finished";
export type TimerSnapshot = Readonly<{
    status: TimerStatus;
    /** Time accumulated before the current running stretch began (ms). */
    elapsedMs: number;
    /** Wall-clock start of the current running stretch (epoch ms); a number only while running. */
    startedAt: number | null;
}>;
export type TimerPrecision = "seconds" | "centiseconds";
export type TimerRounding = "floor" | "ceil";
export declare const timerRecipe: {
    /** A countdown shorter than a second or of 100 hours and more is not a timer this display can show (h:mm:ss). */
    readonly duration: {
        readonly minMs: 1000;
        readonly maxMs: number;
    };
    /**
     * `announceStatus`: whether a status change is spoken. On by default; one screen with several displays (a
     * stopwatch's lap rows, 2026-12-13 Utilverse QA) turns it off on all but the one that owns the status, or each
     * display queues the same "paused" again.
     */
    readonly defaults: {
        readonly size: "large";
        readonly tone: "brand";
        readonly announceStatus: true;
    };
    readonly ring: {
        readonly sizes: {
            readonly medium: 160;
            readonly large: 232;
        };
        readonly strokeWidth: {
            readonly medium: 8;
            readonly large: 10;
        };
        /** Same track and tones as circular Progress; the timer's arc ends are round (Progress keeps butt ends). */
        readonly track: Readonly<{
            source: "theme";
            key: "surfaceSelected";
            alpha?: number;
        }>;
        readonly tones: {
            readonly brand: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly success: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
            readonly warning: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
        readonly linecap: "round";
    };
    readonly digits: {
        /** `large` draws the one value of the screen at the hero number size (the heroNumeric exception), `medium` as a title. */
        readonly large: {
            readonly fontSize: 44;
            readonly lineHeight: 52;
            readonly fontWeight: "600";
            readonly letterSpacing: -0.2;
        };
        readonly medium: {
            readonly variant: "title";
        };
        /** Hundredths sit one step smaller and muted after the seconds. */
        readonly centiseconds: {
            readonly large: "titleLarge";
            readonly medium: "body";
        };
    };
    /** Phase name above the digits (caption, muted) and one dot per phase under the ring, PageIndicator's dots. */
    readonly phase: {
        readonly gap: 8;
        readonly dot: {
            readonly diameter: 8;
            readonly compactGap: 8;
            readonly hitTarget: 44;
            readonly compactHitWidth: 16;
            readonly windowEdgeScale: readonly [0.5, 0.75];
            readonly color: {
                readonly inactive: Readonly<{
                    source: "theme";
                    key: "textWeak";
                    alpha?: number;
                }>;
                readonly current: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly currentNeutral: Readonly<{
                    source: "theme";
                    key: "text";
                    alpha?: number;
                }>;
            };
        };
    };
    readonly gap: 12;
    /** Hundredths redraw on animation frames, but at most every 33ms (≈30 fps): enough to read, half the work of 60. */
    readonly centisecondFrameMs: 33;
};
export declare const idleTimer: TimerSnapshot;
export declare function validateTimerSnapshot(snapshot: TimerSnapshot): void;
export declare function validateTimerDuration(durationMs: number): void;
/** idle or paused → running from `now`; any other status is returned unchanged. */
export declare function startTimer(snapshot: TimerSnapshot, now: number): TimerSnapshot;
/** running → paused, adding the running stretch to `elapsedMs`; any other status is returned unchanged. */
export declare function pauseTimer(snapshot: TimerSnapshot, now: number): TimerSnapshot;
export declare function resetTimer(): TimerSnapshot;
/** Elapsed time at `now`. A clock that moved behind `startedAt` counts the running stretch as zero, never negative. */
export declare function timerElapsedMs(snapshot: TimerSnapshot, now: number): number;
/** Remaining time of a countdown at `now`, never below zero. */
export declare function timerRemainingMs(snapshot: TimerSnapshot, durationMs: number, now: number): number;
/** A running countdown whose time is up becomes `finished` (elapsed = duration); anything else is unchanged. */
export declare function settleTimer(snapshot: TimerSnapshot, durationMs: number, now: number): TimerSnapshot;
/**
 * Clock parts of a duration. A countdown rounds up (`ceil`: it shows 0:01 until it is over), a stopwatch rounds down.
 * With `seconds` precision `centiseconds` is 0.
 */
export declare function splitTimerValue(ms: number, precision: TimerPrecision, rounding: TimerRounding): Readonly<{
    hours: number;
    minutes: number;
    seconds: number;
    centiseconds: number;
}>;
/**
 * Milliseconds until the shown value next changes: a second boundary of the displayed time (seconds precision). The
 * renderer re-arms one timeout per change instead of a fixed interval, so the shown second never drifts.
 */
export declare function timerNextChangeMs(displayedMs: number, rounding: TimerRounding): number;
export type TimerPhaseTone = Exclude<ProgressTone, "danger">;
export type TimerPhase = Readonly<{
    id: string;
    label: string;
    durationMs: number;
    tone?: TimerPhaseTone;
}>;
export type PhasedTimerSnapshot = TimerSnapshot & Readonly<{
    phaseIndex: number;
    cycle: number;
}>;
export type PhasedTimerOptions = Readonly<{
    advance: "auto" | "manual";
    cycles: number | "endless";
}>;
export declare function validateTimerPhases(phases: readonly TimerPhase[], options: PhasedTimerOptions): void;
/**
 * The phase a phased timer is in at `now` (focus → break, repeated). `auto` moves through every phase that ended since
 * the snapshot — coming back 40 minutes later lands in the right phase, `advanced` counting the phases that ended — and
 * starts each next phase at the wall-clock moment the previous one ended. `manual` stops at the end of the phase as
 * `finished` and waits; `nextTimerPhase` moves it on. After the last phase of the last cycle the timer is `finished`.
 */
export declare function resolvePhasedTimer(snapshot: PhasedTimerSnapshot, phases: readonly TimerPhase[], now: number, options: PhasedTimerOptions): Readonly<{
    snapshot: PhasedTimerSnapshot;
    phase: TimerPhase;
    remainingMs: number;
    advanced: number;
}>;
/**
 * A `manual` phased timer waiting at the end of a phase moves to the next phase, idle (the product starts it with
 * `startTimer`). The end of the last cycle has no next phase and is returned unchanged.
 */
export declare function nextTimerPhase(snapshot: PhasedTimerSnapshot, phases: readonly TimerPhase[], options: PhasedTimerOptions): PhasedTimerSnapshot;
//# sourceMappingURL=timer.d.ts.map