import { type CellGridCategoryTone } from "./cell-grid.js";
/**
 * SpinWheel (2026-12-22 Utilverse parts loop: "벌칙 돌림판" was generated as a flickering text, because nothing drew a
 * wheel). The product draws the result first; the wheel only turns until that slice is under the pointer, so what it
 * shows can never differ from the stored result. Angles are degrees clockwise from the pointer at 12 o'clock.
 */
export declare const spinWheelRecipe: {
    /** Under two there is nothing to draw; over 24 a slice at the label's radius is thinner than its caption. */
    readonly items: {
        readonly min: 2;
        readonly max: 24;
    };
    /** Whole turns before landing: enough to read as a spin, few enough that the slices stay visible at the start. */
    readonly turns: 5;
    readonly durationMs: 3200;
    /** The landing stays inside this share of the slice, so it never stops on a line between two results. */
    readonly landing: 0.6;
    readonly maxSize: 340;
    /** Label box along the radius, as shares of it. */
    readonly label: {
        readonly from: 0.26;
        readonly to: 0.94;
    };
    readonly hub: 0.12;
    readonly pointer: 28;
};
export type SpinWheelItem = Readonly<{
    id: string;
    label: string;
}>;
export type SpinWheelSlice = Readonly<{
    id: string;
    label: string;
    startAngle: number;
    endAngle: number;
    midAngle: number;
    tone: CellGridCategoryTone;
}>;
export declare function resolveSpinWheelSlices(items: readonly SpinWheelItem[]): SpinWheelSlice[];
/** The rotation (0–360) that puts the result's slice under the pointer, or `null` when no slice has that id. */
export declare function resolveSpinWheelRest(slices: readonly SpinWheelSlice[], resultId: string | null, spinKey: string): number | null;
/** Where a spin from `current` ends: the whole turns, then on to `rest`. Always forward. */
export declare function resolveSpinWheelTarget(current: number, rest: number): number;
//# sourceMappingURL=spin-wheel.d.ts.map