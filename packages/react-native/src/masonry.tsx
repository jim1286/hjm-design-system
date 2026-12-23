import { useRef, type ComponentRef, type ReactNode } from "react";
import { resolveMasonryColumns, resolveMasonryLayout } from "@hjmds/design-contracts/components/masonry";
import { validateListKeys } from "@hjmds/design-contracts/components/virtual-list";
import { View } from "react-native";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type MasonryProps<T> = { items: readonly T[]; keyExtractor: (item: T) => string; renderItem: (item: T, index: number) => ReactNode; getItemHeight: (item: T, itemWidth: number) => number;
  /** Slot width. Omit it and Masonry measures its own slot, before the first paint; in a hidden slot nothing is drawn until it is shown. */
  width?: number;
  /** Fixed column count. Omit it and the count follows the width (`masonryRecipe.minItemWidth`). */
  columns?: number; gap?: number; label: string; empty?: ReactNode; layoutStyle?: HjmCompositionStyleProp };
export function Masonry<T>(props: MasonryProps<T>) {
  const slotRef = useRef<ComponentRef<typeof View>>(null);
  const { width: measured, onWidthLayout } = useContainerWidth(slotRef, props.width);
  if (props.width !== undefined) return <MasonryFrame {...props} width={props.width} />;
  const { layoutStyle, ...frame } = props;
  return <View ref={slotRef} style={[{ alignSelf: "stretch" }, layoutStyle]} onLayout={event => onWidthLayout(event.nativeEvent.layout.width)}>
    {measured !== null ? <MasonryFrame {...frame} width={measured} /> : null}
  </View>;
}
function MasonryFrame<T>({ items, keyExtractor, renderItem, getItemHeight, width, columns: suppliedColumns, gap = 12, label, empty, layoutStyle }: MasonryProps<T> & { width: number }) {
  const keys = items.map(keyExtractor); validateListKeys(keys, label);
  const columns = suppliedColumns ?? resolveMasonryColumns(width, gap);
  const itemWidth = resolveMasonryLayout([], width, columns, gap).itemWidth;
  const layout = resolveMasonryLayout(items.map(item => getItemHeight(item, itemWidth)), width, columns, gap);
  const { environment } = useHjmNativeTheme();
  // The empty collection keeps its measured width and centers within host-allocated space.
  if (!items.length) return <View accessibilityLabel={label} style={[layoutStyle, { width, alignItems: "center", justifyContent: "center" }]}>{empty}</View>;
  return <View accessibilityLabel={label} style={[layoutStyle, { direction: environment.direction, width, height: layout.height }]}>
    {items.map((item, index) => { const frame = layout.items[index]!; return <View key={keys[index]} style={{ position: "absolute", top: frame.top, width: frame.width, height: frame.height, start: frame.left }}>{renderItem(item, index)}</View>; })}
  </View>;
}
