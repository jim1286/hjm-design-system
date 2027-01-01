export type FlapTextSize = "tiny" | "small" | "medium" | "large";
export type FlapTextColor = "ink" | "leaf" | "leafUpper" | "hinge" | "edge";
/** The product's own board colors as plain color strings; the ones left out stay the theme's. */
export type FlapTextAppearance = Readonly<Partial<Record<FlapTextColor, string>>>;
export type FlapTextMetrics = Readonly<{
    width: number;
    height: number;
    fontSize: number;
    gap: number;
    separator: Readonly<{
        width: number;
        dot: number;
        gap: number;
    }>;
}>;
export declare const flapTextRecipe: {
    /**
     * The characters are parts of an object, not text in the type scale, so `small` and `medium` stand above its 24 cap.
     * `large` stays at the hero number (Unairplane drew 52) and, like it, is for one value a screen.
     */
    readonly sizes: {
        tiny: {
            width: number;
            height: number;
            fontSize: number;
            gap: number;
            separator: {
                width: number;
                dot: number;
                gap: number;
            };
        };
        small: {
            width: number;
            height: number;
            fontSize: number;
            gap: number;
            separator: {
                width: number;
                dot: number;
                gap: number;
            };
        };
        medium: {
            width: number;
            height: number;
            fontSize: number;
            gap: number;
            separator: {
                width: number;
                dot: number;
                gap: number;
            };
        };
        large: {
            width: number;
            height: number;
            fontSize: 44;
            gap: number;
            separator: {
                width: number;
                dot: number;
                gap: number;
            };
        };
    };
    readonly defaults: {
        readonly size: FlapTextSize;
    };
    readonly colors: {
        ink: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        leaf: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        leafUpper: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        hinge: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        edge: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
    };
    readonly hinge: 1.5;
    /** Milliseconds and degrees. `easing` is ease-out cubic for hosts that take a CSS curve. */
    readonly fall: {
        readonly duration: 210;
        readonly stagger: 45;
        readonly staggerCells: 6;
        readonly angle: -86;
        readonly opacity: 0.25;
        readonly perspective: 400;
        readonly easing: "cubic-bezier(0.33, 1, 0.68, 1)";
    };
};
/** The colon is printed between leaves. It never falls and takes no turn. */
export declare function isFlapSeparator(char: string): boolean;
/** One character a cell. `length` is the least number of cells: a longer value is never cut. */
export declare function resolveFlapCells(value: string, length?: number): readonly string[];
/** How long each changed cell waits before it falls, from the start edge; null for a cell that stays as it is. */
export declare function resolveFlapDelays(previous: readonly string[], cells: readonly string[]): readonly (number | null)[];
//# sourceMappingURL=flap-text.d.ts.map