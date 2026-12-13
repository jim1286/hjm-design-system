import { type ReactNode, type Ref } from "react";
import { type VirtualListHandle, type VirtualListRowHeight } from "@hjmds/design-contracts/components/virtual-list";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { VirtualListHandle, VirtualListRowHeight } from "@hjmds/design-contracts/components/virtual-list";
export type VirtualListProps<T> = {
    items: readonly T[];
    keyExtractor: (item: T) => string;
    renderItem: (item: T, index: number) => ReactNode;
    /** A number as before, or `singleLine`/`twoLine` from `layout.rowHeight`. */
    rowHeight: VirtualListRowHeight;
    /** Omitted: the viewport fills its slot (`height: 100%`), which the parent must bound; the window math reads the measured height. */
    height?: number;
    label: string;
    empty?: ReactNode;
    overscan?: number;
    /** Scroll handle: offset, row index, end. `animated` scrolls smoothly unless motion is reduced. */
    scrollRef?: Ref<VirtualListHandle>;
    /** Canonical layout-only placement on the scroll viewport. `height` stays the prop's: the window math reads it. */
    layoutStyle?: HjmCompositionStyleProp;
};
/** Fixed-height rows are an explicit host contract; use List for unconstrained flowing copy. */
export declare function VirtualList<T>({ items, keyExtractor, renderItem, rowHeight: rowHeightProp, height: heightProp, label, empty, overscan, scrollRef, layoutStyle }: VirtualListProps<T>): import("react").JSX.Element;
//# sourceMappingURL=virtual-list.d.ts.map