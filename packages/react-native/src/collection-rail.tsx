import type { ComponentRef } from "react";
import { useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import {
  collectionRailRecipe, validateCollectionRail, resolveCollectionRailLayout, resolveCollectionRailViewport,
  getCollectionRailTargetOffset, getCollectionRailItemOffset, getCollectionRailRevealOffset, getCollectionRailPhysicalOffset,
  type CollectionRailItem, type CollectionRailDensity,
} from "@hjmds/design-contracts/collection-rail";
import { IconButton } from "./actions.js";
import { glyph } from "@hjmds/design-contracts/foundations";
import { resolveIconButtonPresentation } from "@hjmds/design-contracts/recipes";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import { FilledSlotContext } from "./internal/filled-slot.js";
import { ScreenBodyInsetContext } from "./internal/screen-body-inset.js";
import { SurfaceFrameContext } from "./internal/surface-frame.js";
import { cardLiftRoom } from "./internal/card-lift.js";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type CollectionRailLabels = Readonly<{ previous: string; next: string; navigation: string }>;
export type CollectionRailProps<Item extends CollectionRailItem = CollectionRailItem> = Readonly<{
  label: string; items: readonly Item[]; renderItem: (item: Item) => ReactNode;
  labels: CollectionRailLabels; density?: CollectionRailDensity; emptyContent?: ReactNode;
  /** Initial scroll anchor, not a selected item or an open detail target. */
  defaultStartKey?: string; onStartKeyChange?: (key: string | null) => void;
  /**
   * Scroll to the screen edges from inside the default inset ScreenLayout body: the viewport reaches past the body
   * gutter and pads it back, so the first and last items rest on the gutter (no `body-edge` + per-section gutter).
   * Place the rail directly in the body; inside overlays or `body-edge`/`none` bodies there is no gutter to cross.
   */
  bleed?: boolean;
  /** Hide the button row when touch scrolling is the intended navigation. */
  showNavigation?: boolean;
  layoutStyle?: HjmCompositionStyleProp; testID?: string;
}>;

export function CollectionRail<Item extends CollectionRailItem = CollectionRailItem>({ label, items, renderItem, labels, density = collectionRailRecipe.defaults.density,
  emptyContent, defaultStartKey, onStartKeyChange, bleed = false, showNavigation = true, layoutStyle, testID }: CollectionRailProps<Item>) {
  validateCollectionRail(items);
  if (!label.trim() || Object.values(labels).some(value => !value.trim())) throw new TypeError("CollectionRail labels must not be empty");
  const { environment, palette, tokens } = useHjmNativeTheme(), direction = environment.direction;
  const chevronColor = resolveIconButtonPresentation("ghost", palette, false).content;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Same viewport/content room rule as the ListRow bleed, with the screen gutter as the outset. Item geometry keeps
  // using the gutter-aligned width, so offsets and item widths are unchanged by the bleed.
  const bodyInset = useContext(ScreenBodyInsetContext);
  const framePadding = useContext(SurfaceFrameContext);
  // Without `bleed` it still takes up to 16 of the padding it stands in, or the clip cuts the outer cards' lift
  // (2027-01-01). Inside a card that is the card's own padding: the screen gutter put the items outside the card.
  const room = listRowScrollRoom(bleed ? bodyInset : Math.min(tokens.spacing.md, framePadding ?? bodyInset));
  const lift = cardLiftRoom(tokens);
  const outset = room.content.paddingHorizontal;
  // Read before the first paint: from onLayout alone the items were drawn without a width (2026-12-23).
  const { width: viewportWidth, onWidthLayout } = useContainerWidth(scroll, undefined);
  const width = Math.max(0, (viewportWidth ?? 0) - outset * 2);
  const [offset, setOffset] = useState(0);
  const gap = tokens.spacing[collectionRailRecipe.gapSteps[density]];
  const layout = resolveCollectionRailLayout(items.length, width, density, gap);
  const geometry = useRef(layout); geometry.current = layout;
  const logicalOffset = useRef(0);
  const pendingOffset = useRef<number | null>(null);
  const anchor = useRef<string | null>(defaultStartKey ?? items[0]?.id ?? null);
  const focusedKey = useRef<string | null>(null);
  const initialized = useRef(false);
  if (!initialized.current) { validateCollectionRail(items, defaultStartKey); initialized.current = true; }
  const identity = JSON.stringify(items.map(item => item.id));
  function publish(next: number) {
    const state = resolveCollectionRailViewport(geometry.current, next);
    const key = items[state.startIndex]?.id ?? null;
    if (key !== anchor.current) { anchor.current = key; onStartKeyChange?.(key); }
    logicalOffset.current = state.offset; setOffset(state.offset);
  }
  function scrollToOffset(next: number, animated: boolean) {
    const x = getCollectionRailPhysicalOffset(geometry.current, next, direction);
    pendingOffset.current = animated && !environment.reducedMotion ? next : null;
    scroll.current?.scrollTo({ x, animated: animated && !environment.reducedMotion });
    // Native scrollTo also only delivers a command. The host's onScroll owns
    // observed anchors/end state; product callbacks must not report unseen items.
    if (!items.length) publish(0);
  }
  function alignAnchor() {
    const index = Math.max(0, items.findIndex(item => item.id === anchor.current));
    let target = items.length ? getCollectionRailItemOffset(geometry.current, index) : 0;
    const focusedIndex = items.findIndex(item => item.id === focusedKey.current);
    // Match Web: focused actions remain exposed when resize cannot retain both
    // the old leading item and the focused item's complete bounds.
    if (focusedIndex >= 0) target = getCollectionRailRevealOffset(geometry.current, target, focusedIndex);
    scrollToOffset(target, false);
  }
  useLayoutEffect(alignAnchor, [width, density, gap, direction, identity]);
  function navigate(intent: "previous" | "next") {
    scrollToOffset(getCollectionRailTargetOffset(geometry.current, pendingOffset.current ?? logicalOffset.current, intent), true);
  }
  const state = resolveCollectionRailViewport(layout, offset);
  // Use one physical coordinate system on iOS/Android. Reverse only row
  // placement in RTL; keep data, reading order and child state keyed by ID.
  const contentWidth = useRef(0);
  return <View testID={testID} style={[{ direction, minWidth: 0 }, layoutStyle]}>
    <ScrollView ref={scroll} horizontal accessibilityRole="list" accessibilityLabel={label}
      onLayout={event => onWidthLayout(event.nativeEvent.layout.width)}
      onContentSizeChange={nextWidth => {
        // The physical scroll range exists after content layout. Re-align only
        // for width changes; an edited card's height must not reset touch scroll.
        if (nextWidth !== contentWidth.current) { contentWidth.current = nextWidth; alignAnchor(); }
      }}
      onTouchStart={() => { pendingOffset.current = null; }}
      onScroll={event => {
        const next = direction === "rtl" ? geometry.current.maxOffset - event.nativeEvent.contentOffset.x : event.nativeEvent.contentOffset.x;
        if (pendingOffset.current !== null && Math.abs(next - pendingOffset.current) <= 0.5) pendingOffset.current = null;
        publish(next);
      }}
      scrollEventThrottle={16} keyboardShouldPersistTaps="handled" removeClippedSubviews={false}
      style={{ direction: "ltr", ...room.viewport, ...lift.viewport }}
      contentContainerStyle={{ direction: "ltr", flexDirection: direction === "rtl" ? "row-reverse" : "row",
        gap, width: Math.max(layout.contentWidth, width) + outset * 2, paddingTop: tokens.spacing.xs, paddingBottom: tokens.spacing.xs + lift.paddingBottom, ...room.content }}>
      {items.map((item, index) => <View key={item.id} style={{ width: layout.itemWidth, direction }}
        onFocus={() => { focusedKey.current = item.id; scrollToOffset(getCollectionRailRevealOffset(geometry.current, logicalOffset.current, index), false); }}
        onBlur={() => { if (focusedKey.current === item.id) focusedKey.current = null; }}>
        {/* The row stretches every item to the tallest; a Card or Surface fills it so neighbours end on one line (2026-12-23). */}
        <FilledSlotContext.Provider value>{renderItem(item)}</FilledSlotContext.Provider>
      </View>)}
      {items.length === 0 ? emptyContent : null}
    </ScrollView>
    {showNavigation && items.length > 0 && <View accessibilityLabel={labels.navigation} style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: tokens.spacing.xs, marginTop: tokens.spacing.sm }}>
      {/* Tool actions: icon buttons named by the localized label, matching Web (2026-10-17 review E9). */}
      <IconButton label={labels.previous} tone="ghost" disabled={state.atStart} onPress={() => navigate("previous")}><ChevronGlyph direction="start" size={glyph.sm} color={chevronColor} /></IconButton>
      <IconButton label={labels.next} tone="ghost" edge="end" disabled={state.atEnd} onPress={() => navigate("next")}><ChevronGlyph direction="end" size={glyph.sm} color={chevronColor} /></IconButton>
    </View>}
  </View>;
}
