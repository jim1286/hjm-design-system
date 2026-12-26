type Direction = "ltr" | "rtl";
/** Distance scrolled from the reading start, from a scroll event's `x`. */
export declare function readingScrollOffset(x: number, contentWidth: number, viewport: number, direction: Direction): number;
/** Left edge of the viewport in content coordinates, where `onLayout` measures the items. Negative in a short right-to-left row. */
export declare function physicalScrollOffset(reading: number, contentWidth: number, viewport: number, direction: Direction): number;
/** The `x` for `scrollTo` that puts the viewport's left edge at `physical`. */
export declare function scrollToX(physical: number, contentWidth: number, viewport: number, direction: Direction): number;
export {};
//# sourceMappingURL=reading-scroll.d.ts.map