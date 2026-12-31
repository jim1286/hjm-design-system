/** The scale. Rows that are compared must be given the same one. */
export type RangeBarDomain = Readonly<{
    min: number;
    max: number;
}>;
export type RangeBarDescriptor = Readonly<{
    /** The whole spoken text, values and units included ("Monday, low 3°, high 11°, now 7°"): only the product can word them. */
    label: string;
    domain: RangeBarDomain;
    low: number;
    high: number;
    /** One value on the same scale, such as the current one. It may lie outside low–high. */
    marker?: number | undefined;
}>;
/** Places on the scale, 0–1 from its start. */
export type ResolvedRangeBar = Readonly<{
    low: number;
    high: number;
    marker: number | null;
}>;
export declare const rangeBarRecipe: {
    readonly height: 8;
    readonly radius: "full";
    readonly fill: Readonly<{
        source: "theme";
        key: "contentBrand";
        alpha?: number;
    }>;
    readonly line: {
        readonly color: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly width: 1;
    };
    /** Filled with the ground and ringed with the text colour, so it reads on the bar and beside it. */
    readonly marker: {
        readonly size: 12;
        readonly border: 2;
        readonly ground: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly ink: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
    /** Each value is the centre of the bar's round end, so low = high is a dot and a narrow range is never drawn wider than a broad one. */
    readonly cap: number;
    /** Room at both ends of the scale for half a marker. Kept without one too, or a row with a marker would use another scale. */
    readonly inset: number;
};
export declare function resolveRangeBar({ label, domain, low, high, marker }: RangeBarDescriptor): ResolvedRangeBar;
//# sourceMappingURL=range-bar.d.ts.map