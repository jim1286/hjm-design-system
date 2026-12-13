import { layout } from "./foundations.js";

export function resolveVirtualWindow(count: number, rowHeight: number, viewportHeight: number, scrollTop: number, overscan = 3) {
  if (!Number.isInteger(count) || count < 0 || !Number.isFinite(rowHeight) || rowHeight <= 0 || !Number.isFinite(viewportHeight) || viewportHeight <= 0 || !Number.isFinite(scrollTop) || scrollTop < 0 || !Number.isInteger(overscan) || overscan < 0) throw new TypeError("Invalid VirtualList dimensions");
  const totalHeight = count * rowHeight;
  const offset = Math.min(scrollTop, Math.max(0, totalHeight - viewportHeight));
  return { start: Math.max(0, Math.floor(offset / rowHeight) - overscan), end: Math.min(count, Math.ceil((offset + viewportHeight) / rowHeight) + overscan), totalHeight, offset };
}
export function validateListKeys(keys: readonly string[], label: string) {
  if (!label.trim() || new Set(keys).size !== keys.length || keys.some(key => !key.trim())) throw new TypeError("List needs a label and unique nonempty keys");
}
export const virtualListRecipe = { layout: "fixed-row-window", overscan: 3, readingOrder: "source" } as const;

/**
 * Row height by name (2026-12-08 HJM extension design 2 §3): `singleLine` (title only) and `twoLine` (title + one line)
 * are `layout.rowHeight`, so a list does not carry ListRow's measured numbers. A number is still accepted as before.
 */
export type VirtualListRowHeight = number | "singleLine" | "twoLine";

/** Pixels of a row height: a name from `layout.rowHeight`, or a positive finite number. */
export function resolveVirtualListRowHeight(rowHeight: VirtualListRowHeight): number {
  if (rowHeight === "singleLine" || rowHeight === "twoLine") return layout.rowHeight[rowHeight];
  if (typeof rowHeight !== "number" || !Number.isFinite(rowHeight) || rowHeight <= 0) {
    throw new TypeError(`Invalid VirtualList rowHeight: ${String(rowHeight)}`);
  }
  return rowHeight;
}

/**
 * The scroll handle a VirtualList hands to `scrollRef` on both renderers: offsets in points/CSS pixels, an index for a
 * row (rows are fixed height, so it is exact), the end. `animated` follows reduced motion on the Web.
 */
export type VirtualListHandle = Readonly<{
  scrollToOffset(options: Readonly<{ offset: number; animated?: boolean }>): void;
  scrollToIndex(options: Readonly<{ index: number; animated?: boolean }>): void;
  scrollToEnd(options?: Readonly<{ animated?: boolean }>): void;
}>;
