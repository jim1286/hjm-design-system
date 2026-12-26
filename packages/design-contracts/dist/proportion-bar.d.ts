import { type ResolvedTheme, type ThemeColors } from "./colors.js";
export type ProportionBarSize = "regular" | "large";
export type ProportionSegment = Readonly<{
    id: string;
    label: string;
    /** Any non-negative amount; the bar divides by the sum. */
    value: number;
    /** `#rrggbb`. Default: the chart series colour at the segment's index, so a chart beside the bar agrees. */
    color?: string;
    /** Shown and spoken instead of the percentage ("12분"). */
    valueLabel?: string;
}>;
export type ProportionBarDescriptor = Readonly<{
    /** What is being divided; the bar's accessible name starts with it. */
    label: string;
    segments: readonly ProportionSegment[];
    /** Shown instead of a legend when every value is 0 or there are no segments. */
    emptyLabel: string;
}>;
export type ResolvedProportionSegment = Readonly<{
    id: string;
    label: string;
    color: string;
    /** Ink for content drawn on the segment. */
    contentColor: string;
    /** Share of the bar, 0–100, unrounded: the drawn width. */
    share: number;
    valueText: string;
}>;
export type ResolvedProportionBar = Readonly<{
    empty: boolean;
    /** Every segment in the given order, 0 included: what the legend lists. */
    segments: readonly ResolvedProportionSegment[];
    /** The segments that take room on the bar. */
    drawn: readonly ResolvedProportionSegment[];
    accessibilityLabel: string;
}>;
export declare const proportionBarRecipe: {
    readonly defaults: {
        readonly size: ProportionBarSize;
    };
    /** `large` has room for a glyph on the segment. */
    readonly heights: {
        readonly regular: 12;
        readonly large: 24;
    };
    readonly gap: 2;
    readonly radius: "full";
    /** A present part never disappears, however small. */
    readonly minSegmentWidth: 4;
    readonly content: {
        readonly size: 14;
        readonly minSegmentWidth: number;
    };
    readonly empty: {
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 1;
        readonly text: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "body";
    };
    /** For product colours that can match the ground (a white team colour). */
    readonly outline: {
        readonly color: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly width: 1;
    };
    readonly legendGap: 8;
    /**
     * Non-text contrast (WCAG 1.4.11): only a decorative glyph is drawn on a segment. At text contrast one of three icons
     * turned black beside two white ones. White is tried first; text on a segment would need 4.5 of its own.
     */
    readonly minContrast: 3;
};
/**
 * Whole percentages that add up to 100 (largest remainder). A present part never reads 0% and never the whole: those become
 * `<1%` and `>99%`, which need no translation.
 */
export declare function resolvePercentLabels(values: readonly number[]): string[];
export declare function resolveProportionBar({ label, segments, emptyLabel }: ProportionBarDescriptor, theme: ResolvedTheme, palette?: Readonly<Pick<ThemeColors, "onStatusFill">>): ResolvedProportionBar;
//# sourceMappingURL=proportion-bar.d.ts.map