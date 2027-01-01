import { useContext, useImperativeHandle, useRef, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import { FlatList, RefreshControl, View, type LayoutChangeEvent, type RefreshControlProps, type ScrollEvent } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { screenPatternRecipe } from "@hjmds/design-contracts/screen-patterns";
import { resolveVirtualListRowHeight, resolveVirtualWindow, validateListKeys, type VirtualListHandle, type VirtualListRowHeight } from "@hjmds/design-contracts/components/virtual-list";
import { listRowRecipe } from "@hjmds/design-contracts/recipes";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { ScreenBodyInsetContext, ScreenBodyScrollContext } from "./internal/screen-body-inset.js";
import { BodyOffsetReporterContext, ContentBelowReporterContext, useContentBelowTracker } from "./internal/scroll-edge-fade.js";
import { SheetBodyContext, SheetScrollOwnershipContext } from "./internal/sheet-body-scroll.js";
import { useHjmNativeTheme } from "./provider.js";
import { useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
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
export function VirtualList<T>({ items, keyExtractor, renderItem, rowHeight: rowHeightProp, height, label, empty, overscan = 3, scrollRef, onRefresh, refreshing = false, refreshLabel }: VirtualListProps<T>) {
  const rowHeight = resolveVirtualListRowHeight(rowHeightProp);
  const bodyScroll = useContext(ScreenBodyScrollContext);
  const bodyInset = useContext(ScreenBodyInsetContext);
  // Two questions: whether a pull here is the sheet's, and whether a touch here must hold a sheet around it, which is
  // also so in an overlay opened from that sheet.
  const inSheetBody = useContext(SheetBodyContext);
  const holdsSheet = useContext(SheetScrollOwnershipContext) !== null;
  const list = useRef<FlatList<T>>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  useImperativeHandle(scrollRef, () => ({
    scrollToOffset: options => list.current?.scrollToOffset(options),
    scrollToIndex: options => list.current?.scrollToIndex(options),
    scrollToEnd: options => list.current?.scrollToEnd(options),
  }), []);
  const fill = height === undefined;
  // Only the list that fills the screen body says whether content continues under the footer; a fixed-height one is not
  // what the footer covers. The reporter is the nearest screen's, also inside a sheet: an overlay drops the covered one's.
  const reportBelow = useContext(ContentBelowReporterContext);
  const reportOffset = useContext(BodyOffsetReporterContext);
  const reports = fill && reportBelow !== null;
  const below = useContentBelowTracker(reports ? reportBelow : null);
  // A screen-scrolled body wraps its children in an unbounded ScrollView: a filling list there gets no height and
  // would neither bound nor virtualise (2026-12-08 HJM extension design 2 §3). A fixed-height list stays allowed.
  if (fill && bodyScroll === "screen") throw new TypeError("VirtualList needs ScreenLayout scroll=\"content\"");
  if (fill && measured === 0) throw new TypeError("VirtualList without height needs a bounded slot");
  if (onRefresh && !refreshLabel?.trim()) throw new TypeError("VirtualList onRefresh requires a localized refreshLabel");
  // Both would answer the same downward pull.
  if (onRefresh && inSheetBody) throw new TypeError("VirtualList onRefresh conflicts with a Sheet's pull to dismiss");
  if (onRefresh && bodyScroll === "screen") throw new TypeError("VirtualList onRefresh needs ScreenLayout scroll=\"content\"; a scrolling screen refreshes through its own onRefresh");
  validateListKeys(items.map(keyExtractor), label);
  const viewport = fill ? measured : height;
  // The first screenful is sized from the slot, so the fill list mounts once the slot is measured: before the first
  // paint, or from the first layout where the slot was hidden. Only onLayout may say the slot has no height; a parent
  // that is still measuring itself can answer 0 before the paint.
  const slotRef = useRef<ComponentRef<typeof View>>(null);
  useMeasureBeforePaint(slotRef, viewport === null, (frame) => { if (frame.height > 0) setMeasured(frame.height); });
  // A hidden slot (`display: none`) is 0 wide too; that is not an unbounded slot.
  const measureSlot = ({ width, height: next }: Readonly<{ width: number; height: number }>) => { if (width === 0 && next === 0) return false; setMeasured(next); return true; };
  if (viewport === null) return <View ref={slotRef} style={{ flex: 1, minHeight: 0 }} onLayout={event => { measureSlot(event.nativeEvent.layout); }} />;
  resolveVirtualWindow(items.length, rowHeight, viewport, 0, overscan);
  // FlatList clips its rows, so it keeps the shared ListRow bleed room (row text on the host's content edge, the row
  // fill not cut; 2026-10-17, as Web). Filling a `scroll="content"` body, it reaches across the body gutter as
  // useScreenBodyScrollRoom does, so rows stand on the gutter and the clip is the screen edge (never less than the bleed).
  const room = fill && bodyScroll === "content" ? listRowScrollRoom(Math.max(bodyInset, listRowRecipe.surfaceBleed)) : listRowScrollRoom();
  // ScrollView defaults to flexGrow: 1; a fixed list disables it so the declared viewport stays `height` in a tall host.
  const frame = fill ? { flex: 1, minHeight: 0 } : { height, flexGrow: 0, flexShrink: 0 };
  return <FlatList ref={list} data={items} accessibilityLabel={label} keyExtractor={keyExtractor}
    // A list under a search field: the first press on a row chooses it instead of only closing the keyboard.
    keyboardShouldPersistTaps="handled"
    style={{ ...frame, ...room.viewport }} getItemLayout={(_data, index) => ({ length: rowHeight, offset: index * rowHeight, index })}
    // Empty guidance occupies the viewport, not a zero-height first row.
    contentContainerStyle={[room.content, items.length === 0 ? { flexGrow: 1, justifyContent: "center", alignItems: "center" } : undefined]}
    initialNumToRender={Math.ceil(viewport / rowHeight) + overscan} ListEmptyComponent={<View>{empty}</View>}
    {...(fill ? { onLayout: (event: LayoutChangeEvent) => { if (measureSlot(event.nativeEvent.layout)) below.onViewport(event.nativeEvent.layout.height); } } : {})}
    {...(reports ? { onContentSizeChange: (_width: number, next: number) => below.onContent(next), onScroll: (event: ScrollEvent) => { const { y } = event.nativeEvent.contentOffset; below.onOffset(y); reportOffset?.(y); }, scrollEventThrottle: 16 } : {})}
    {...(onRefresh ? { refreshControl: <ListRefreshControl refreshing={refreshing} onRefresh={onRefresh} accessibilityLabel={refreshLabel} /> } : {})}
    // Inside a Sheet the list is the sheet's scroller: SheetScrollView lends its offset to pull-to-dismiss (or keeps
    // the gesture in a scrollable sheet), the wiring products used to add by hand (2026-11-06 sheet scroll audit).
    {...(holdsSheet ? { renderScrollComponent: props => <SheetScrollView {...props} /> } : {})}
    renderItem={({ item, index }) => <View style={{ height: rowHeight }}>{renderItem(item, index)}</View>} />;
}

// The scroll view clones this element with `style` (and itself as `children` on Android); pass them on.
function ListRefreshControl(props: RefreshControlProps) {
  const { palette } = useHjmNativeTheme();
  const tint = resolveColorReference(screenPatternRecipe.refresh.tint, palette);
  return <RefreshControl {...props} tintColor={tint} colors={[tint]} progressBackgroundColor={resolveColorReference(screenPatternRecipe.refresh.background, palette)} />;
}
