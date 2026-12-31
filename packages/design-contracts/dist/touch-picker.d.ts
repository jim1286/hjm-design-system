/**
 * TouchPicker (beta, 2026-12-30 Utilverse parts: "everyone puts a finger on the screen and one is picked" had no part
 * that follows more than one finger). The numbers fingers get, when a pick may happen and how it is drawn.
 */
import { type CellGridCategoryTone } from "./cell-grid.js";
export type TouchPickerMode = "one" | "teams";
/** Finger numbers, from 1. Every team has at least one finger, and team sizes differ by one at most. */
export type TouchPickerResult = Readonly<{
    mode: "one";
    picked: readonly number[];
}> | Readonly<{
    mode: "teams";
    teams: readonly (readonly number[])[];
}>;
export declare const touchPickerRecipe: {
    /** How long the fingers have to stay the same people before a pick. */
    readonly settleMs: 1500;
    /** An iPhone reports five at most, an iPad and most Android phones ten. */
    readonly maxFingers: 10;
    readonly minFingers: 2;
    readonly teams: {
        readonly min: 2;
        readonly max: 5;
        readonly default: 2;
    };
    readonly pad: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 1;
        readonly radius: "lg";
        readonly minHeight: 320;
    };
    /** Wide enough to be seen around a finger. Chosen and left-out rings differ in width and size, not in colour only. */
    readonly rings: {
        readonly waiting: {
            readonly size: 104;
            readonly width: 5;
            readonly opacity: 1;
        };
        readonly chosen: {
            readonly size: 132;
            readonly width: 12;
            readonly opacity: 1;
        };
        readonly rest: {
            readonly size: 104;
            readonly width: 2;
            readonly opacity: 0.4;
        };
    };
    /** How much a waiting ring grows until the pick. */
    readonly swell: 0.14;
    /** The number stands above the ring, where the hand does not cover it, and below it near the top edge. */
    readonly badge: {
        readonly size: 32;
        readonly gap: 4;
    };
};
export type TouchPickerRing = keyof typeof touchPickerRecipe.rings;
export declare function validateTouchPicker(input: Readonly<{
    label: string;
    teams: number;
    settleMs: number;
}>): void;
/** The lowest free number, so the others keep theirs when one leaves. `null` when the pad is full. */
export declare function nextTouchPickerNumber(taken: readonly number[]): number | null;
/** Fewest fingers for a pick: two, or one for every team. */
export declare function touchPickerMinimum(mode: TouchPickerMode, teams: number): number;
/** `random` gives 0 up to 1, like Math.random. */
export declare function pickTouchPickerResult(numbers: readonly number[], mode: TouchPickerMode, teams: number, random: () => number): TouchPickerResult;
/** How one finger's ring looks: its state, colour and the text on it. A team is a letter in front of the number ("A 3"). */
export declare function resolveTouchPickerRing(number: number, result: TouchPickerResult | null): Readonly<{
    ring: TouchPickerRing;
    tone: CellGridCategoryTone;
    text: string;
}>;
//# sourceMappingURL=touch-picker.d.ts.map