export declare const progressRecipe: {
    readonly slots: readonly ["root", "track", "indicator", "label", "value"];
    readonly defaults: {
        readonly size: "medium";
        readonly tone: "brand";
        readonly shape: "linear";
        readonly max: 100;
        readonly showValue: true;
    };
    readonly sizes: {
        readonly small: 4;
        readonly medium: 10;
        readonly large: 14;
    };
    readonly segmented: {
        readonly gap: 4;
    };
    readonly circular: {
        readonly sizes: {
            readonly small: 24;
            readonly medium: 40;
            readonly large: 64;
        };
        readonly strokeWidth: {
            readonly small: 3;
            readonly medium: 4;
            readonly large: 6;
        };
    };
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
    /** The unfilled part is a pale tint of the same meaning, never grey (2027-01-01). `resolveStatusSurface` names. */
    readonly track: Readonly<{
        source: "theme";
        key: "surfaceSelected";
        alpha?: number;
    }>;
    readonly trackSurfaces: {
        readonly brand: "info";
        readonly success: "success";
        readonly warning: "warning";
        readonly danger: "danger";
    };
    /** The amount is what people look for. A worded `valueText` is copy, not a number, and keeps `wordedVariant`. */
    readonly value: {
        readonly textVariant: "titleLarge";
        readonly fontWeight: "600";
        readonly wordedVariant: "caption";
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
    /** The filled part ends round wherever it stops. */
    readonly fillRadius: "full";
    readonly radius: "full";
};
export type ProgressSize = keyof typeof progressRecipe.sizes;
export type ProgressTone = keyof typeof progressRecipe.tones;
export type ProgressShape = "linear" | "circular";
/** Same determinate quantity, painted in equal units (Diairy activity days); never a step-navigation engine. */
export declare function resolveProgressSegments(value: number | undefined, max: number, count: number | undefined, shape: ProgressShape): readonly number[] | undefined;
//# sourceMappingURL=progress-recipe.d.ts.map