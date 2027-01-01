/** `gooey` is deprecated (2027-01-01): use `slide`, which moves the line straight to the chosen tab. */
export type TabsAppearance = "standard" | "slide" | "gooey";
export type GooeyIndicatorRect = Readonly<{
    x: number;
    width: number;
}>;
/** A product's explicit appearance wins; vertical tabs keep the canonical line.
 * Plain profile sliding is not an implicit request for elastic gooey stretching. */
export declare function resolveTabsAppearance(appearance: TabsAppearance | undefined, selectionMotion?: "none" | "slide", orientation?: "horizontal" | "vertical"): TabsAppearance;
/** Both renderers interpolate measured bounds without changing selection or panels. */
export declare function resolveTabIndicator(from: GooeyIndicatorRect, to: GooeyIndicatorRect, appearance: "slide" | "gooey"): {
    readonly duration: 320;
    readonly input: readonly [0, 0.45, 1];
    readonly x: readonly [number, number, number];
    readonly width: readonly [number, number, number];
} | {
    readonly duration: 200;
    readonly spring: "move";
    readonly input: readonly [0, 1];
    readonly x: readonly [number, number];
    readonly width: readonly [number, number];
};
/** Capture the current JS-driver frame before cancellation so rapid input starts
 * where the indicator is visible, rather than jumping to the abandoned target. */
export declare function sampleTabIndicator(recipe: ReturnType<typeof resolveTabIndicator>, progress: number): GooeyIndicatorRect;
/**
 * Stretch only the selected indicator; tab hit targets and text never move.
 * @deprecated `slide` is the one moving indicator (2027-01-01). Kept until the next major.
 */
export declare function resolveGooeyIndicator(from: GooeyIndicatorRect, to: GooeyIndicatorRect): {
    readonly duration: 320;
    readonly input: readonly [0, 0.45, 1];
    readonly x: readonly [number, number, number];
    readonly width: readonly [number, number, number];
};
/** A pager publishes fractional item indexes without rendering React each frame.
 * Selection and panel activation stay owned by value/onValueChange at settle. */
export type TabSwipePosition = Readonly<{
    get: () => number;
    subscribe: (listener: (position: number) => void) => () => void;
}>;
export declare function resolveSwipeTabIndicator(rects: readonly (GooeyIndicatorRect | undefined)[], position: number): GooeyIndicatorRect | null;
//# sourceMappingURL=gooey-navigation.d.ts.map