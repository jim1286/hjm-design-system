import type { ComponentRef } from "react";
import { useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { shortcutRailRecipe, validateShortcutRail, revealShortcut, type ShortcutRailEmphasis, type ShortcutRailItem } from "@hjmds/design-contracts/shortcut-rail";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { RailChipWidthContext } from "./internal/rail-chip.js";
import { useScrollerState } from "./internal/scroller-state.js";
import { physicalScrollOffset, readingScrollOffset, scrollToX } from "./internal/reading-scroll.js";

export type ShortcutRailProps<Item extends ShortcutRailItem = ShortcutRailItem> = Readonly<{
  // Infer payload from items; a product's base-typed handler must not erase extra fields.
  label: string; items: readonly Item[]; onAction(item: NoInfer<Item>): void;
  /** Controls before the item list, in the same scroll/wrap flow. */
  leading?: ReactNode;
  layout?: "scroll" | "wrap";
  size?: keyof typeof chipRecipe.sizes;
  /** `strong` uses the control outline and primary label, for a rail placed beside other outlined controls. */
  emphasis?: ShortcutRailEmphasis;
  renderLeading?(item: NoInfer<Item>): ReactNode;
  layoutStyle?: HjmCompositionStyleProp; testID?: string;
}> & (Readonly<{ onRemove(item: NoInfer<Item>): void; removeLabel(item: NoInfer<Item>): string; removeIcon?: ReactNode; isRemovable?(item: NoInfer<Item>): boolean }>
  | Readonly<{ onRemove?: never; removeLabel?: never; removeIcon?: never; isRemovable?: never }>);

export function ShortcutRail<Item extends ShortcutRailItem>({ label, items, onAction, onRemove, removeLabel, removeIcon, isRemovable, leading,
  layout = shortcutRailRecipe.defaults.layout, size = chipRecipe.defaults.size, emphasis = shortcutRailRecipe.defaults.emphasis, renderLeading, layoutStyle, testID }: ShortcutRailProps<Item>) {
  validateShortcutRail(items, label, layout);
  const { palette, tokens, environment } = useHjmNativeTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const at = useScrollerState(scroll, () => ({ viewport: 0, contentWidth: 0, offset: 0 }));
  const [itemMaxWidth, setItemMaxWidth] = useState<number>(shortcutRailRecipe.itemMaxWidth);
  // Only a row that overflows was given its width from outside. A row as wide as its items must not cap them at the
  // width they have now, or a name that grows later stays cut.
  function fitItems() {
    const narrow = at().viewport > 0 && at().contentWidth > at().viewport;
    setItemMaxWidth(narrow ? Math.min(shortcutRailRecipe.itemMaxWidth, at().viewport) : shortcutRailRecipe.itemMaxWidth);
  }
  const frames = useRef(new Map<string, { x: number; width: number }>());
  const leadingFrame = useRef<{ x: number; width: number } | null>(null);
  const hasLeading = leading != null && leading !== false;
  const metrics = chipRecipe.sizes[size], presentation = { ...chipRecipe.states.idle, ...shortcutRailRecipe.emphasis[emphasis] };
  const visualHeight = visibleControlHeight(metrics.height, environment.minimumVisualTarget);
  const targetHeight = Math.max(visualHeight, shortcutRailRecipe.minTouchTarget);
  const paintInset = (targetHeight - visualHeight) / 2;
  const content = resolveColorReference(presentation.content, palette);
  function revealFrame(frame: { x: number; width: number } | null | undefined) {
    const { direction } = environment;
    // A right-to-left row's place is counted back from the content's width, and iOS moves a short one off its start if asked.
    if (!frame || at().viewport <= 0 || (direction === "rtl" && at().contentWidth <= at().viewport)) return;
    const left = physicalScrollOffset(at().offset, at().contentWidth, at().viewport, direction);
    const x = revealShortcut(left, at().viewport, frame.x, frame.width);
    if (x !== left) scroll.current?.scrollTo({ x: scrollToX(x, at().contentWidth, at().viewport, direction), animated: false });
  }
  function reveal(id: string) { revealFrame(frames.current.get(id)); }
  const removable = (item: Item) => !!onRemove && isRemovable?.(item) !== false;
  if (!items.length && !hasLeading) return null;
  const controls = hasLeading ? <View onLayout={event => { leadingFrame.current = event.nativeEvent.layout; }}
    onFocus={() => { if (layout === "scroll") revealFrame(leadingFrame.current); }}
    style={{ flexDirection: "row", alignItems: "center", direction: environment.direction }}>
      <RailChipWidthContext.Provider value={layout === "scroll" ? itemMaxWidth : null}>{leading}</RailChipWidthContext.Provider></View> : null;
  const entries = items.map(item => <View key={item.id} onLayout={event => { frames.current.set(item.id, event.nativeEvent.layout); }}
      onFocus={() => { if (layout === "scroll") reveal(item.id); }} style={{ maxWidth: layout === "wrap" ? "100%" : itemMaxWidth, flexDirection: "row", direction: environment.direction, alignItems: "stretch",
        opacity: item.disabled ? chipRecipe.states.disabledOpacity : 1 }}>
      <View pointerEvents="none" accessible={false} style={{ position: "absolute", top: paintInset, bottom: paintInset, left: 0, right: 0,
        borderWidth: chipRecipe.borderWidth, borderRadius: tokens.radius[chipRecipe.radius],
        borderColor: resolveColorReference(presentation.border, palette), backgroundColor: resolveColorReference(presentation.background, palette) }} />
      <Pressable accessibilityRole="button" accessibilityLabel={item.label} accessibilityHint={item.description} accessibilityState={{ disabled: !!item.disabled }}
        disabled={item.disabled} testID={testID ? `${testID}-${item.id}` : undefined} onPress={() => { if (!item.disabled) onAction(item); }}
        style={({ pressed }) => ({ flexShrink: 1, flexDirection: "row", alignItems: "center", gap: metrics.gap,
          minWidth: shortcutRailRecipe.actionMinWidth, minHeight: targetHeight, paddingStart: metrics.paddingHorizontal,
          paddingEnd: removable(item) ? 0 : metrics.paddingHorizontal,
          borderRadius: tokens.radius[chipRecipe.radius], opacity: pressed ? chipRecipe.states.pressedOpacity : 1 })}>
        {renderLeading ? <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{renderLeading(item)}</View> : null}
        <Text fontRole="ui" variant={metrics.textVariant} {...(layout === "scroll" ? { numberOfLines: 1 } : {})} style={{ flexShrink: 1, minWidth: 0, color: content, fontWeight: chipRecipe.label.fontWeight }}>{item.label}</Text>
      </Pressable>
      {onRemove && removable(item) ? <Pressable accessibilityRole="button" accessibilityLabel={removeLabel(item)} accessibilityState={{ disabled: !!item.disabled }}
        hitSlop={environment.direction === "rtl" ? { left: shortcutRailRecipe.removeHitSlop } : { right: shortcutRailRecipe.removeHitSlop }}
        disabled={item.disabled} testID={testID ? `${testID}-remove-${item.id}` : undefined} onPress={() => { if (!item.disabled) onRemove(item); }}
        style={({ pressed }) => ({ width: shortcutRailRecipe.removeWidth, minHeight: targetHeight, alignItems: "center", justifyContent: "center",
          borderRadius: tokens.radius[chipRecipe.radius], opacity: pressed ? chipRecipe.states.pressedOpacity : 1 })}>
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{removeIcon ?? <LucideGlyph icon={X} size={shortcutRailRecipe.glyph} color={content} />}</View>
      </Pressable> : null}
    </View>);
  if (layout === "wrap") return <View accessibilityRole="list" accessibilityLabel={label} testID={testID}
    style={[{ flexDirection: "row", flexWrap: "wrap", gap: shortcutRailRecipe.gap, direction: environment.direction }, layoutStyle]}>{controls}{entries}</View>;
  return <ScrollView horizontal ref={scroll} accessibilityRole="list" accessibilityLabel={label} testID={testID}
    showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" removeClippedSubviews={false}
    onLayout={event => { const { width } = event.nativeEvent.layout; if (width !== at().viewport) { at().viewport = width; fitItems(); } }}
    onContentSizeChange={width => { at().contentWidth = width; if (width > at().viewport) fitItems(); }}
    onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
      at().offset = environment.direction === "ltr" ? contentOffset.x : readingScrollOffset(contentOffset.x, contentSize.width, layoutMeasurement.width, environment.direction);
    }} scrollEventThrottle={16}
    style={[{ flexGrow: 0, direction: environment.direction }, layoutStyle]}
    contentContainerStyle={{ flexDirection: "row", gap: shortcutRailRecipe.gap,
      paddingVertical: metrics.hitSlop }}>
    {controls}{entries}
  </ScrollView>;
}
