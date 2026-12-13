export declare function resolveVirtualWindow(count: number, rowHeight: number, viewportHeight: number, scrollTop: number, overscan?: number): {
    start: number;
    end: number;
    totalHeight: number;
    offset: number;
};
export declare function validateListKeys(keys: readonly string[], label: string): void;
export declare const virtualListRecipe: {
    readonly layout: "fixed-row-window";
    readonly overscan: 3;
    readonly readingOrder: "source";
};
/**
 * Row height by name (2026-12-08 HJM extension design 2 §3): `singleLine` (title only) and `twoLine` (title + one line)
 * are `layout.rowHeight`, so a list does not carry ListRow's measured numbers. A number is still accepted as before.
 */
export type VirtualListRowHeight = number | "singleLine" | "twoLine";
/** Pixels of a row height: a name from `layout.rowHeight`, or a positive finite number. */
export declare function resolveVirtualListRowHeight(rowHeight: VirtualListRowHeight): number;
/**
 * The scroll handle a VirtualList hands to `scrollRef` on both renderers: offsets in points/CSS pixels, an index for a
 * row (rows are fixed height, so it is exact), the end. `animated` follows reduced motion on the Web.
 */
export type VirtualListHandle = Readonly<{
    scrollToOffset(options: Readonly<{
        offset: number;
        animated?: boolean;
    }>): void;
    scrollToIndex(options: Readonly<{
        index: number;
        animated?: boolean;
    }>): void;
    scrollToEnd(options?: Readonly<{
        animated?: boolean;
    }>): void;
}>;
//# sourceMappingURL=virtual-list.d.ts.map