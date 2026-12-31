import { type NumericRangeConfig } from "./number-field.js";
export declare const rulerPickerRecipe: {
    /** dp between two ticks, which is also how far a finger moves for one step. */
    readonly tickGap: 8;
    readonly tick: {
        readonly width: 1;
        readonly minor: 12;
        readonly middle: 16;
        readonly major: 24;
        readonly color: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
    };
    readonly needle: {
        readonly width: 2;
        readonly height: 40;
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
    };
    readonly label: {
        readonly width: number;
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly height: number;
    readonly disabledOpacity: 0.5;
    /** Ticks between two numbers. */
    readonly majorEvery: 10;
    /** Beyond this the steps are too fine to aim at with a finger; also bounds the list the renderer counts. */
    readonly maxTicks: 10001;
    /** Ticks the drawn part of the ruler moves by, so the renderer draws again every 20 ticks and not at every one. */
    readonly windowStep: 20;
    /** ms after a drag ends before it counts as stopped, unless a glide begins first. */
    readonly settleDelay: 100;
};
export type RulerScale = Readonly<{
    /** Number of values that can be chosen. */
    count: number;
    valueAt(index: number): number;
    /** The nearest tick to any number. */
    indexOf(value: number): number;
    /** The tick's number counted from zero in steps, not from `min`: 35.5 by 0.1 starts at 355, so 36 is 360. */
    ordinalAt(index: number): number;
}>;
/** A `max` that is not a whole number of steps from `min` cannot be chosen: the ruler ends at the last step below it. */
export declare function resolveRulerScale(config: NumericRangeConfig): RulerScale;
export type RulerTickKind = "major" | "middle" | "minor";
/** `ordinal` from `RulerScale.ordinalAt`, so numbers fall on round values: 35.5–42 by 0.1 is labelled 36, 37, … */
export declare function resolveRulerTick(ordinal: number, majorEvery: number): RulerTickKind;
/** The tick under the needle for a scroll position. */
export declare function resolveRulerIndex(offset: number, count: number): number;
/** First and last tick to draw for a scroll position: the box and about its own width on either side. */
export declare function resolveRulerWindow(offset: number, width: number, count: number): Readonly<{
    first: number;
    last: number;
}>;
//# sourceMappingURL=ruler-picker.d.ts.map