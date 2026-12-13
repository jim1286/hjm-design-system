import { useContext, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { FlatList, View } from "react-native";
import { resolveVirtualListRowHeight, resolveVirtualWindow, validateListKeys, type VirtualListHandle, type VirtualListRowHeight } from "@hjmds/design-contracts/components/virtual-list";
import { listRowRecipe } from "@hjmds/design-contracts/recipes";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { ScreenBodyInsetContext, ScreenBodyScrollContext } from "./internal/screen-body-inset.js";
import { SheetScrollOwnershipContext } from "./internal/sheet-body-scroll.js";
import { SheetScrollView } from "./internal/sheet-scroll-view.js";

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
};

/** FlatList owns recycling and native assistive scrolling; rowHeight must fit the host's current text scale. */
export function VirtualList<T>({ items, keyExtractor, renderItem, rowHeight: rowHeightProp, height, label, empty, overscan = 3, scrollRef }: VirtualListProps<T>) {
  const rowHeight = resolveVirtualListRowHeight(rowHeightProp);
  const bodyScroll = useContext(ScreenBodyScrollContext);
  const bodyInset = useContext(ScreenBodyInsetContext);
  const inSheet = useContext(SheetScrollOwnershipContext) !== null;
  const list = useRef<FlatList<T>>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  useImperativeHandle(scrollRef, () => ({
    scrollToOffset: options => list.current?.scrollToOffset(options),
    scrollToIndex: options => list.current?.scrollToIndex(options),
    scrollToEnd: options => list.current?.scrollToEnd(options),
  }), []);
  const fill = height === undefined;
  // A screen-scrolled body wraps its children in an unbounded ScrollView: a filling list there gets no height and
  // would neither bound nor virtualise (2026-12-08 HJM extension design 2 §3). A fixed-height list stays allowed.
  if (fill && bodyScroll === "screen") throw new TypeError("VirtualList needs ScreenLayout scroll=\"content\"");
  if (fill && measured === 0) throw new TypeError("VirtualList without height needs a bounded slot");
  validateListKeys(items.map(keyExtractor), label);
  const viewport = fill ? measured : height;
  // The first screenful is sized from the slot's first layout, so the fill list mounts after that layout.
  if (viewport === null) return <View style={{ flex: 1, minHeight: 0 }} onLayout={event => setMeasured(event.nativeEvent.layout.height)} />;
  resolveVirtualWindow(items.length, rowHeight, viewport, 0, overscan);
  // FlatList clips its rows, so it keeps the shared ListRow bleed room (row text on the host's content edge, the row
  // fill not cut; 2026-10-17, as Web). Filling a `scroll="content"` body, it reaches across the body gutter as
  // useScreenBodyScrollRoom does, so rows stand on the gutter and the clip is the screen edge (never less than the bleed).
  const room = fill && bodyScroll === "content" ? listRowScrollRoom(Math.max(bodyInset, listRowRecipe.surfaceBleed)) : listRowScrollRoom();
  // ScrollView defaults to flexGrow: 1; a fixed list disables it so the declared viewport stays `height` in a tall host.
  const frame = fill ? { flex: 1, minHeight: 0 } : { height, flexGrow: 0, flexShrink: 0 };
  return <FlatList ref={list} data={items} accessibilityLabel={label} keyExtractor={keyExtractor}
    style={{ ...frame, ...room.viewport }} getItemLayout={(_data, index) => ({ length: rowHeight, offset: index * rowHeight, index })}
    // Empty guidance occupies the viewport, not a zero-height first row.
    contentContainerStyle={[room.content, items.length === 0 ? { flexGrow: 1, justifyContent: "center", alignItems: "center" } : undefined]}
    initialNumToRender={Math.ceil(viewport / rowHeight) + overscan} ListEmptyComponent={<View>{empty}</View>}
    {...(fill ? { onLayout: (event: { nativeEvent: { layout: { height: number } } }) => setMeasured(event.nativeEvent.layout.height) } : {})}
    // Inside a Sheet the list is the sheet's scroller: SheetScrollView lends its offset to pull-to-dismiss (or keeps
    // the gesture in a scrollable sheet), the wiring products used to add by hand (2026-11-06 sheet scroll audit).
    {...(inSheet ? { renderScrollComponent: props => <SheetScrollView {...props} /> } : {})}
    renderItem={({ item, index }) => <View style={{ height: rowHeight }}>{renderItem(item, index)}</View>} />;
}
