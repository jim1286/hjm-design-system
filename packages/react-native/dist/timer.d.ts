import { timerRecipe, type TimerPhaseTone, type TimerPrecision, type TimerSnapshot } from "@hjmds/design-contracts/components/timer";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { TimerPhaseTone, TimerPrecision, TimerSnapshot };
export type TimerDisplayTone = keyof typeof timerRecipe.ring.tones;
/**
 * TimerDisplay (beta): shows a countdown (ring) or a stopwatch (digits) from a snapshot the product stores. The time is
 * read from the wall clock against the snapshot, so it is right after the screen sleeps or the app returns; nothing is
 * counted in ticks. No start/pause/lap buttons: the screen's footer owns its primary action. The product moves the
 * snapshot with the pure functions of `@hjmds/design-contracts/components/timer` (startTimer, pauseTimer, settleTimer…).
 */
/**
 * A display speaks its status changes unless `announceStatus={false}`; one that stays silent needs no `statusLabels`.
 */
type TimerStatusAnnouncement = Readonly<{
    /** Speak a status change (default `true`). */
    announceStatus?: true;
    /** Spoken once when the status changes to each of these. Not drawn. */
    statusLabels: Readonly<{
        running: string;
        paused: string;
        finished: string;
    }>;
}> | Readonly<{
    /**
     * `false`: status changes are not spoken. For the other displays of a screen that already speaks the status
     * through one display (a stopwatch's main reading over its lap rows), so the same status is not queued once per
     * display. `announceRemainingAt` still speaks.
     */
    announceStatus: false;
    statusLabels?: Readonly<{
        running: string;
        paused: string;
        finished: string;
    }>;
}>;
export type TimerDisplayProps = TimerStatusAnnouncement & Readonly<{
    /** Accessible name ("Egg timer"). Not drawn. */
    label: string;
    snapshot: TimerSnapshot;
    /** A countdown's length (1 s to under 100 h). Omit it for a stopwatch. */
    durationMs?: number;
    /** Countdown `ring`, stopwatch `digits`. A stopwatch has no end to fill, so `ring` without `durationMs` throws. */
    presentation?: "ring" | "digits";
    /** Ring 160/232 with stroke 8/10 (`timerRecipe.ring`); only a slot genuinely narrower than that shrinks it. */
    size?: "medium" | "large";
    /** Countdown `seconds` (rounded up: 0:01 until it is over), stopwatch `centiseconds` (rounded down). */
    precision?: TimerPrecision;
    tone?: TimerDisplayTone;
    /** A phased timer's current phase: its name above the digits and one dot per phase under the ring. */
    phase?: Readonly<{
        label: string;
        index: number;
        count: number;
        tone?: TimerPhaseTone;
    }>;
    /** Screen-reader value ("3 minutes 20 seconds left"); the product knows the language. */
    formatAccessibleValue: (ms: number) => string;
    /** Countdown only: when the remaining time passes one of these (ms), the formatted value is spoken once. */
    announceRemainingAt?: readonly number[];
    /** `false` while the screen is out of focus: no ticks, no animation, no callbacks. The app in the background is the same. */
    active?: boolean;
    /** A countdown reaching zero: once per running stretch (`startedAt`), also when it already ended at mount or on return. */
    onFinish?: () => void;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function TimerDisplay({ label, snapshot, durationMs, presentation: suppliedPresentation, size, precision: suppliedPrecision, tone, phase, formatAccessibleValue, statusLabels, announceStatus, announceRemainingAt, active, onFinish, layoutStyle, }: TimerDisplayProps): import("react").JSX.Element;
//# sourceMappingURL=timer.d.ts.map