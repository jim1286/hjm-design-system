import { Animated, type LayoutChangeEvent } from "react-native";
export type SelectionRect = Readonly<{
    x: number;
    y: number;
    width: number;
    height: number;
}>;
type SelectionIndicatorOptions = Readonly<{
    /** Selected item, or null when nothing is selected. */
    selected: string | null;
    /** Ids of the items on screen. The place of one that has been taken away is another item's now. */
    items: readonly string[];
    /** `none` keeps the selection paint on the item itself; `measured` is then false and no indicator is drawn. */
    motion: "none" | "slide";
    /** The mark's own box inside the measured item, for example an underline along its bottom edge. */
    resolveRect?: (item: SelectionRect) => SelectionRect;
}>;
type SelectionIndicator = Readonly<{
    /** Measured boxes by item id, relative to the element that holds both the items and the mark. */
    rects: Readonly<Record<string, SelectionRect>>;
    onItemLayout: (id: string) => (event: LayoutChangeEvent) => void;
    /**
     * Whether to draw the travelling mark. Until the selected item has been measured the item paints its own selection,
     * so the first frame is already right and the mark appears exactly on top of it.
     */
    measured: boolean;
    /** Whether the item's copy takes the selected colour: it follows the mark, not the tap, so ink never precedes its fill. */
    isPainted: (id: string) => boolean;
    /** Position and size of the mark; spread into an `Animated.View` inside a `PhysicalLayer`, together with its paint. */
    style: Readonly<{
        position: "absolute";
        left: Animated.Value;
        top: Animated.Value;
        width: Animated.Value;
        height: Animated.Value;
    }>;
}>;
/** One selection mark that slides between measured items (SegmentedControl, Tabs). */
export declare function useSelectionIndicator({ selected, items, motion, resolveRect }: SelectionIndicatorOptions): SelectionIndicator;
export {};
//# sourceMappingURL=selection-indicator.d.ts.map