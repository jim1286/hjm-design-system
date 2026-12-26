/**
 * Rating sizes (2026-12-13 Utilverse QA: a record row's five 28pt stars wrapped 4 + 1 beside their value text).
 * `small` is the read-only row size: 14pt stars 4 apart (5 stars = 86pt) next to a caption value. An input keeps
 * `medium`, whose 44pt radio targets need the larger mark.
 */
export type RatingSize = "small" | "medium";
export type RatingValueLabelVisibility = "visible" | "hidden";
export declare const ratingRecipe: {
    readonly defaults: {
        readonly size: "medium";
        readonly valueLabelVisibility: "visible";
    };
    readonly sizes: {
        readonly small: {
            readonly star: "xs";
            readonly gap: "xxs";
            readonly valueTextVariant: "caption";
        };
        readonly medium: {
            readonly star: "lg";
            readonly gap: "xs";
            readonly valueTextVariant: "body";
        };
    };
};
export declare function resolveRatingSize(size: RatingSize): {
    star: 14 | 28;
    gap: 4 | 8;
    gapToken: "xxs" | "xs";
    valueTextVariant: "caption" | "body";
};
export type RatingDescriptor = Readonly<{
    label: string;
    value: number | null;
    max?: number;
    readOnly?: boolean;
    size?: RatingSize;
}>;
/** A bounded row remains a rating rather than an unbounded repeated-icon list.
 * Null means unrated; zero and fractional averages are meaningful only in read-only summaries. */
export declare function resolveRating({ label, value, max, readOnly, size }: RatingDescriptor): {
    max: number;
    value: number | null;
    size: RatingSize;
    fractions: number[];
};
export type ComparisonImage = Readonly<{
    src: string;
    width: number;
    height: number;
    label: string;
}>;
export type ImageComparisonDescriptor = Readonly<{
    label: string;
    before: ComparisonImage;
    after: ComparisonImage;
    value: number;
}>;
/** Both pictures share one coordinate system. Reject mismatched aspect ratios
 * instead of silently stretching or cropping the evidence being compared. */
export declare function resolveImageComparison({ label, before, after, value }: ImageComparisonDescriptor): {
    aspectRatio: number;
    fraction: number;
};
//# sourceMappingURL=reference-controls.d.ts.map