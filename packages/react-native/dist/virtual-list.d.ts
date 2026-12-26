import { type ReactNode, type Ref } from "react";
import { type VirtualListHandle, type VirtualListRowHeight } from "@hjmds/design-contracts/components/virtual-list";
export type { VirtualListHandle, VirtualListRowHeight } from "@hjmds/design-contracts/components/virtual-list";
export type VirtualListProps<T> = {
    items: readonly T[];
    keyExtractor: (item: T) => string;
    renderItem: (item: T, index: number) => ReactNode;
    /** A number as before, or `singleLine`/`twoLine` from `layout.rowHeight`. */
    rowHeight: VirtualListRowHeight;
    /** Omitted: the list fills its slot, which the parent must bound (a `ScreenLayout scroll="content"` body). */
    height?: number;
    label: string;
    empty?: ReactNode;
    overscan?: number;
    /** Scroll handle: offset, row index, end (FlatList's own methods). */
    scrollRef?: Ref<VirtualListHandle>;
    /**
     * Pull to refresh, with ScreenLayout's names. For a list that owns its scrolling; a ScreenLayout that already has
     * `onRefresh` keeps the gesture, and in a Sheet the pull closes the sheet. Requires `refreshLabel`.
     */
    onRefresh?: () => void;
    /** True only for a refresh the user pulled; a background refetch must not move the list. */
    refreshing?: boolean;
    refreshLabel?: string;
};
/** FlatList owns recycling and native assistive scrolling; rowHeight must fit the host's current text scale. */
export declare function VirtualList<T>({ items, keyExtractor, renderItem, rowHeight: rowHeightProp, height, label, empty, overscan, scrollRef, onRefresh, refreshing, refreshLabel }: VirtualListProps<T>): import("react").JSX.Element;
//# sourceMappingURL=virtual-list.d.ts.map