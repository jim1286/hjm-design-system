import { jsx as _jsx } from "react/jsx-runtime";
import { useContext, useImperativeHandle, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import { resolveVirtualListRowHeight, resolveVirtualWindow, validateListKeys } from "@hjmds/design-contracts/components/virtual-list";
import { listRowRecipe } from "@hjmds/design-contracts/recipes";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { ScreenBodyInsetContext, ScreenBodyScrollContext } from "./internal/screen-body-inset.js";
import { SheetScrollOwnershipContext } from "./internal/sheet-body-scroll.js";
import { SheetScrollView } from "./internal/sheet-scroll-view.js";
/** FlatList owns recycling and native assistive scrolling; rowHeight must fit the host's current text scale. */
export function VirtualList({ items, keyExtractor, renderItem, rowHeight: rowHeightProp, height, label, empty, overscan = 3, scrollRef }) {
    const rowHeight = resolveVirtualListRowHeight(rowHeightProp);
    const bodyScroll = useContext(ScreenBodyScrollContext);
    const bodyInset = useContext(ScreenBodyInsetContext);
    const inSheet = useContext(SheetScrollOwnershipContext) !== null;
    const list = useRef(null);
    const [measured, setMeasured] = useState(null);
    useImperativeHandle(scrollRef, () => ({
        scrollToOffset: options => list.current?.scrollToOffset(options),
        scrollToIndex: options => list.current?.scrollToIndex(options),
        scrollToEnd: options => list.current?.scrollToEnd(options),
    }), []);
    const fill = height === undefined;
    // A screen-scrolled body wraps its children in an unbounded ScrollView: a filling list there gets no height and
    // would neither bound nor virtualise (2026-12-08 HJM extension design 2 §3). A fixed-height list stays allowed.
    if (fill && bodyScroll === "screen")
        throw new TypeError("VirtualList needs ScreenLayout scroll=\"content\"");
    if (fill && measured === 0)
        throw new TypeError("VirtualList without height needs a bounded slot");
    validateListKeys(items.map(keyExtractor), label);
    const viewport = fill ? measured : height;
    // The first screenful is sized from the slot's first layout, so the fill list mounts after that layout.
    if (viewport === null)
        return _jsx(View, { style: { flex: 1, minHeight: 0 }, onLayout: event => setMeasured(event.nativeEvent.layout.height) });
    resolveVirtualWindow(items.length, rowHeight, viewport, 0, overscan);
    // FlatList clips its rows, so it keeps the shared ListRow bleed room (row text on the host's content edge, the row
    // fill not cut; 2026-10-17, as Web). Filling a `scroll="content"` body, it reaches across the body gutter as
    // useScreenBodyScrollRoom does, so rows stand on the gutter and the clip is the screen edge (never less than the bleed).
    const room = fill && bodyScroll === "content" ? listRowScrollRoom(Math.max(bodyInset, listRowRecipe.surfaceBleed)) : listRowScrollRoom();
    // ScrollView defaults to flexGrow: 1; a fixed list disables it so the declared viewport stays `height` in a tall host.
    const frame = fill ? { flex: 1, minHeight: 0 } : { height, flexGrow: 0, flexShrink: 0 };
    return _jsx(FlatList, { ref: list, data: items, accessibilityLabel: label, keyExtractor: keyExtractor, style: { ...frame, ...room.viewport }, getItemLayout: (_data, index) => ({ length: rowHeight, offset: index * rowHeight, index }), 
        // Empty guidance occupies the viewport, not a zero-height first row.
        contentContainerStyle: [room.content, items.length === 0 ? { flexGrow: 1, justifyContent: "center", alignItems: "center" } : undefined], initialNumToRender: Math.ceil(viewport / rowHeight) + overscan, ListEmptyComponent: _jsx(View, { children: empty }), ...(fill ? { onLayout: (event) => setMeasured(event.nativeEvent.layout.height) } : {}), ...(inSheet ? { renderScrollComponent: props => _jsx(SheetScrollView, { ...props }) } : {}), renderItem: ({ item, index }) => _jsx(View, { style: { height: rowHeight }, children: renderItem(item, index) }) });
}
//# sourceMappingURL=virtual-list.js.map