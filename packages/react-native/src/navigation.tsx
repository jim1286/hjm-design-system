import { resolveDensityDefault } from "@hjmds/design-contracts/components/design-system-provider";
import type { ComponentRef } from "react";
import {
  getTabNavigationTarget,
  resolveInitialTabValue,
  tabsBehaviorDefaults,
  type AsyncCollectionState,
  type CollectionItemDescriptor,
  type CollectionSelectionModel,
  type TabsActivationMode,
  type TabsDirection,
  type TabsMountPolicy,
  type TabsOrientation,
  type TabsPanelMode,
} from "@hjmds/design-contracts/behaviors";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  resolveBottomNavigationActivation,
  resolveBottomNavigationConfiguration,
  resolveBottomNavigationDescriptor,
  validateBottomNavigationProminence,
  resolveBottomNavigationInlineActionIndex,
  validateBottomNavigationLeadingAction,
  type BottomNavigationActivation,
  type BottomNavigationConfiguration,
  type BottomNavigationDescriptor,
  type ResolvedBottomNavigationCounterBadge,
  type ResolvedBottomNavigationItemDescriptor,
} from "@hjmds/design-contracts/components/bottom-navigation";
import {
  flattenCollectionItems,
  validateCollection,
  type CollectionSource,
} from "@hjmds/design-contracts/components/collection";
import type { LinkDestination } from "@hjmds/design-contracts/components/link";
import {
  createLoadMoreController,
  validateLoadMoreDescriptor,
  type LoadMoreDescriptor,
  type LoadMoreMode,
  type LoadMoreRequestHandler,
  type LoadMoreRequestOutcome,
  type LoadMoreRequestReason,
} from "@hjmds/design-contracts/components/load-more";
import {
  backdrop,
  shadow,
  glyph,
  overlayMotion,
  resolveScrimOpacity,
  radius,
  spacing,
} from "@hjmds/design-contracts/foundations";
import {
  resolveSwipeTabIndicator, type TabSwipePosition,
  resolveTabIndicator,
  resolveTabsAppearance,
  sampleTabIndicator,
  type GooeyIndicatorRect,
  type TabsAppearance,
} from "@hjmds/design-contracts/gooey-navigation";
import {
  bottomNavigationRecipe,
  counterBadgeRecipe,
  loadMoreRecipe,
  menuRecipe,
  spinnerRecipe,
  tabsRecipe,
  topBarRecipe,
  type LoadMoreDensity,
  type MenuDensity,
  type MenuPresentation,
  type TabSize,
  type TabsIndicator,
  type TabsLayout,
  type TabsOverflow,
} from "@hjmds/design-contracts/recipes";
import {
  Fragment,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  AppState,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  findNodeHandle,
  useWindowDimensions,
  type ModalProps,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { RecipeButton } from "./internal/recipe-button.js";
import { BottomNavigationInsetReporterContext } from "./internal/bottom-navigation-inset.js";
import { NavigationReselectContext } from "./internal/navigation-reselect.js";
export { useBottomNavigationReselect } from "./internal/navigation-reselect.js";
export {
  BottomNavigationInsetProvider,
  useBottomNavigationInset,
  type BottomNavigationInsetProviderProps,
} from "./internal/bottom-navigation-inset.js";
import { isWebRenderer, webOnly, webTabProps } from "./internal/web-a11y.js";

export type { TabsAppearance };

import { Button, IconButton } from "./actions.js";
import { ScreenExitButton, type ScreenExit } from "./internal/screen-exit.js";
import { validateScreenExit, validateTopBarActionGroup, type TopBarActionGroupItemDescriptor } from "@hjmds/design-contracts/screen-patterns";
import { Spinner } from "./feedback.js";
import { useControllableState } from "./internal/state.js";
import { minimumTargetStyle, resolveNativeShadowElevation } from "./internal/styles.js";
import { Text } from "./primitives.js";
import { resolveNativeMenuPosition } from "./internal/menu-position.js";
import { HjmNativeProvider, useHjmNativeTheme } from "./provider.js";
import { useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
import { OverlayPresenter, useOverlaySafeAreaInsets } from "./internal/overlay-containment.js";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import X from "lucide-react-native/icons/x";
import { PressableSurface } from "./internal/pressable-surface.js";
import { PhysicalLayer } from "./internal/physical-layer.js";
import { useSelectionIndicator } from "./internal/selection-indicator.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { resolveOverlayEdgeWidth, usePresentedPopup } from "./internal/overlay-motion.js";
import { ChosenMark } from "./internal/chosen-mark.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./internal/glyph-appearance.js";
import { resolveActiveRowStyle } from "./internal/selection-treatment.js";

export type TabItem<Value extends string = string> = Readonly<{
  id: Value;
  label: string;
  disabled?: boolean;
  badge?: string;
  badgeAccessibilityLabel?: string;
  renderLeading?: (appearance: TabLeadingRenderProps) => ReactNode;
  /** Optional localized name for this item's tab panel. */
  panelAccessibilityLabel?: string;
  panel?: ReactNode;
}>;

export type TabLeadingRenderProps = Readonly<{
  selected: boolean;
  disabled: boolean;
  color: string;
  /** Pixel size resolved from `tabsRecipe.icon.glyph`. */
  size: number;
}>;

type TabsSelection<Value extends string> =
  | Readonly<{
      value: Value;
      defaultValue?: never;
      onValueChange: (value: Value) => void;
    }>
  | Readonly<{
      value?: never;
      defaultValue?: Value;
      onValueChange?: (value: Value) => void;
    }>;

type TabsBaseProps<Value extends string> = Readonly<{
  /** Stable id used to associate external panels and automation targets. */
  id?: string;
  label: string;
  activationMode?: TabsActivationMode;
  mountPolicy?: TabsMountPolicy;
  panelMode?: TabsPanelMode;
  appearance?: TabsAppearance;
  /** How the mark reaches the chosen tab. Default `slide`; `none` places it at once. */
  selectionMotion?: "slide" | "none";
  /** Fractional pager position; selection commits through onValueChange. Horizontal only. */
  swipePosition?: TabSwipePosition;
  orientation?: TabsOrientation;
  direction?: TabsDirection;
  loop?: boolean;
  size?: TabSize;
  layout?: TabsLayout;
  overflow?: TabsOverflow;
  /** Selection mark: the 2pt underline (default) or a brand-tinted pill behind the selected tab. */
  indicator?: TabsIndicator;
  /** Set false when panels are rendered separately with `TabPanel`. */
  renderPanels?: boolean;
  children?: (selectedValue: Value) => ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
    }>;

type TabsCollectionProps<Value extends string> = Readonly<{ items: readonly TabItem<Value>[] }>;

export type TabsProps<Value extends string = string> = TabsBaseProps<Value> &
  TabsCollectionProps<Value> & TabsSelection<Value>;

function encodedTabId(value: string): string {
  return encodeURIComponent(value);
}

export function getTabId(tabsId: string, value: string): string {
  return `${tabsId}-tab-${encodedTabId(value)}`;
}

export function getTabPanelId(
  tabsId: string,
  value: string,
  mode: TabsPanelMode = "keyed",
): string {
  return mode === "dynamic"
    ? `${tabsId}-panel`
    : `${tabsId}-panel-${encodedTabId(value)}`;
}

export function getDynamicTabPanelId(tabsId: string): string {
  return getTabPanelId(tabsId, "", "dynamic");
}

type ExternalTabPanelBaseProps = Readonly<{
  tabsId: string;
  activeValue: string;
  label: string;
  children: ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
  }>;

export type TabPanelProps = ExternalTabPanelBaseProps &
  (
    | Readonly<{
        mode: "dynamic";
        value?: never;
        mountPolicy?: never;
      }>
    | Readonly<{
        mode?: "keyed";
        value: string;
        mountPolicy?: TabsMountPolicy;
      }>
  );

/** External panel host for products that keep routing, query, or list state outside Tabs. */
export function TabPanel(props: TabPanelProps) {
  const { tabsId, activeValue, label, children, layoutStyle } = props;
  assertNoRemovedStyleProps("TabPanel", props, ["style"]);
  const dynamic = props.mode === "dynamic";
  const value = dynamic ? activeValue : props.value;
  const selected = value === activeValue;
  const mountPolicy = dynamic
    ? "active"
    : props.mountPolicy ?? tabsBehaviorDefaults.mountPolicy;
  const [visited, setVisited] = useState(selected);
  useEffect(() => {
    if (selected) setVisited(true);
  }, [selected]);
  const mounted = dynamic || selected || mountPolicy === "always" ||
    (mountPolicy === "visited" && visited);
  if (!mounted) return null;
  return (
    <View
      nativeID={getTabPanelId(tabsId, value, dynamic ? "dynamic" : "keyed")}
      accessibilityLabel={label}
      accessibilityLabelledBy={getTabId(tabsId, dynamic ? activeValue : value)}
      accessibilityElementsHidden={!selected}
      importantForAccessibility={selected ? "auto" : "no-hide-descendants"}
      pointerEvents={selected ? "auto" : "none"}
      role="tabpanel"
      style={[layoutStyle, selected ? null : { display: "none" }]}
    >
      {children}
    </View>
  );
}


/** Draws nothing while `items` is empty: a list still on its way or emptied by its reader must not take the screen down. */
export function Tabs<Value extends string = string>(props: TabsProps<Value>) {
  return Array.isArray(props.items) && props.items.length === 0 ? null : <FilledTabs {...props} />;
}

// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
function FilledTabs<Value extends string = string>(props: TabsProps<Value>) {
  const {
    id,
    label,
    items,
    value: valueProp,
    defaultValue,
    onValueChange,
    activationMode = tabsBehaviorDefaults.activationMode,
    mountPolicy = tabsBehaviorDefaults.mountPolicy,
    panelMode = tabsBehaviorDefaults.panelMode,
    appearance: suppliedAppearance,
    selectionMotion,
    swipePosition,
    orientation = tabsBehaviorDefaults.orientation,
    direction: directionProp,
    loop = tabsBehaviorDefaults.loop,
    size = tabsRecipe.defaults.size,
    layout = tabsRecipe.defaults.layout,
    overflow = tabsRecipe.defaults.overflow,
    indicator = tabsRecipe.defaults.indicator,
    renderPanels = true,
    children,
    layoutStyle,
  } = props;
  assertNoRemovedStyleProps("Tabs", props, ["style", "tabListStyle"]);
  if (!label.trim()) throw new TypeError("Tabs label must not be empty");
  if (panelMode === "dynamic" && mountPolicy !== "active") {
    throw new TypeError("Tabs dynamic panelMode requires active mountPolicy");
  }
  if ("options" in props || !Array.isArray(items)) throw new TypeError("Tabs requires items; options was removed");
  const tabItems = items;
  if (!(indicator in tabsRecipe.indicators)) throw new TypeError(`Unsupported Tabs indicator: ${String(indicator)}`);
  const mark = tabsRecipe.indicators[indicator];
  const filled = (indicator === "filled" || indicator === "solid");
  const theme = useHjmNativeTheme();
  const { colors, environment } = theme;
  const direction = directionProp ?? environment.direction;
  const sizeContract = tabsRecipe.sizes[size];
  const fitted = tabsRecipe.layouts[layout].fitted;
  const scrollable = tabsRecipe.overflow[overflow].scrollable;
  const descriptors = tabItems.map((item) => ({
      id: item.id,
      label: item.label,
      ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
    }));
  const collectionFallback = resolveInitialTabValue(descriptors);
  if (collectionFallback === undefined) throw new TypeError("Tabs requires an enabled option");
  if (valueProp !== undefined) resolveInitialTabValue(descriptors, valueProp);
  const initialRef = useRef<Readonly<{ value: Value }> | null>(null);
  if (initialRef.current === null) {
    const initial = resolveInitialTabValue(descriptors, valueProp ?? defaultValue);
    if (initial === undefined) throw new TypeError("Tabs requires an enabled option");
    initialRef.current = { value: initial };
  }
  const [storedValue, setSelected] = useControllableState({
    ...(valueProp === undefined ? {} : { value: valueProp }),
    defaultValue: initialRef.current.value,
    ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
  });
  const controlled = valueProp !== undefined;
  const storedValueValid = descriptors.some(
    (item) => item.id === storedValue && !item.disabled,
  );
  const selected = storedValueValid ? storedValue : collectionFallback;
  const [focusValue, setFocusValue] = useState(selected);
  const [visited, setVisited] = useState<ReadonlySet<Value>>(() => new Set([selected]));
  const tabRefs = useRef(new Map<Value, ComponentRef<typeof View>>());
  const markMotion = selectionMotion ?? theme.designProfile?.interactions.selectionMotion ?? tabsRecipe.defaults.selectionMotion;
  const appearance = resolveTabsAppearance(suppliedAppearance, markMotion, orientation);
  const swiped = orientation === "horizontal" && swipePosition !== undefined;
  // Vertical tabs resolve to the canonical line (`standard`), which slides along the list's edge like the horizontal one.
  const slides = !swiped && (orientation === "vertical" ? markMotion === "slide" && suppliedAppearance !== "standard" : appearance === "slide");
  const line = tabsRecipe.indicatorHeight;
  const slidingMark = useSelectionIndicator({
    selected,
    items: tabItems.map(item => item.id),
    motion: slides ? "slide" : "none",
    // The line straddles the list divider; the filled pill is the tab's own box.
    resolveRect: rect => filled ? rect
      : orientation === "horizontal" ? { x: rect.x, y: rect.y + rect.height - line / 2, width: rect.width, height: line }
        : { x: direction === "rtl" ? rect.x - line / 2 : rect.x + rect.width - line / 2, y: rect.y, width: line, height: rect.height },
  });
  const indicatorRects = slidingMark.rects;
  const tabScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [tabViewport, setTabViewport] = useState(0);
  const [tabContentWidth, setTabContentWidth] = useState(0);
  const destination = indicatorRects[selected];
  const scrolledTo = useRef<Value | null>(null);
  // Where the row is, and where a choice is taking it until it arrives, a finger takes over or the system stops it.
  const tabOffset = useRef(0);
  const scrollTarget = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (orientation !== "horizontal" || !scrollable || fitted || !destination || !tabViewport) return;
    // Physical RTL offset keeps selected labels visible at 200% scale (iOS showcase).
    const x = Math.max(0, Math.min(destination.x + destination.width / 2 - tabViewport / 2, tabContentWidth - tabViewport));
    // Only a new choice travels; the first placement and relayouts are already in view. The heavier selected label changes
    // the tab's width right after the tap, so a row on its way takes the new target instead of jumping to it.
    const chosen = scrolledTo.current !== null && scrolledTo.current !== selected;
    const travels = (chosen || scrollTarget.current !== null) && !environment.reducedMotion;
    scrolledTo.current = selected;
    // A new choice always asks again: a finger may have kept the row from an earlier target without the system saying so.
    if (!chosen && travels && scrollTarget.current !== null && Math.abs(scrollTarget.current - x) < 1) return;
    scrollTarget.current = travels && Math.abs(tabOffset.current - x) >= 1 ? x : null;
    // A jump may send no scroll event: the first placement on a right-to-left iOS row does not.
    if (!travels) tabOffset.current = x;
    tabScroll.current?.scrollTo({ x, animated: travels });
  }, [selected, destination, tabViewport, tabContentWidth, direction, orientation, scrollable, fitted, environment.reducedMotion]);
  const previousIndicator = useRef<{ value: Value; rect: GooeyIndicatorRect } | null>(null);
  const swipeX = useRef(new Animated.Value(0)).current;
  const swipeWidth = useRef(new Animated.Value(0)).current;
  // One journey owns one recipe and one progress. Reusing the progress wrote the next journey's 0 through the mapping still on
  // screen, which showed the previous starting tab for a frame.
  const [travel, setTravel] = useState<Readonly<{ recipe: ReturnType<typeof resolveTabIndicator>; progress: Animated.Value }> | null>(null);
  const interruptedIndicator = useRef<GooeyIndicatorRect | null>(null);
  useLayoutEffect(() => {
    const interrupted = interruptedIndicator.current;
    interruptedIndicator.current = null;
    if (swipePosition || appearance !== "gooey" || !destination) {
      previousIndicator.current = null; setTravel(null); return;
    }
    const previous = previousIndicator.current;
    // The heavier selected label changes the tab's width right after the tap: a mark already on its way takes the new
    // target from where it is, one at rest follows the relayout at once.
    const from = interrupted ?? (previous && previous.value !== selected ? previous.rect : null);
    const moves = from !== null && !environment.reducedMotion && AppState.currentState === "active";
    const recipe = resolveTabIndicator(moves ? from : destination, destination, appearance);
    const progress = new Animated.Value(moves ? 0 : 1);
    previousIndicator.current = { value: selected, rect: destination };
    setTravel({ recipe, progress });
    if (!moves) return;
    let running = true;
    // Width morphing must use the JS driver; transforms alone would distort the pill corners.
    Animated.timing(progress, { toValue: 1, duration: recipe.duration, useNativeDriver: false }).start(({ finished }) => { if (finished) running = false; });
    const subscription = AppState.addEventListener("change", state => {
      if (state !== "active") { running = false; progress.stopAnimation(); progress.setValue(1); }
    });
    return () => {
      subscription.remove();
      // Read, never written: this mapping stays on screen until the next journey renders.
      progress.stopAnimation(value => { if (running) interruptedIndicator.current = sampleTabIndicator(recipe, value); });
    };
  }, [appearance, selected, destination, environment.reducedMotion, swipePosition]);


  useLayoutEffect(() => {
    if (!swipePosition || orientation !== "horizontal") return;
    const place = (position = swipePosition.get()) => {
      const rect = resolveSwipeTabIndicator(tabItems.map(item => indicatorRects[item.id]), position);
      if (!rect) return;
      swipeX.setValue(rect.x); swipeWidth.setValue(rect.width);
    };
    place();
    return swipePosition.subscribe(place);
  }, [swipePosition, indicatorRects, orientation, swipeX, swipeWidth, tabItems]);
  useEffect(() => {
    if (!controlled && !storedValueValid) setSelected(collectionFallback);
  }, [collectionFallback, controlled, setSelected, storedValueValid]);
  useEffect(() => {
    if (!descriptors.some((item) => item.id === focusValue && !item.disabled)) {
      setFocusValue(selected);
    }
  }, [descriptors, focusValue, selected]);
  useEffect(() => {
    setVisited((current) => {
      const known = new Set(tabItems.map((item) => item.id));
      const next = new Set([...current].filter((id) => known.has(id)));
      next.add(selected);
      if (next.size === current.size && [...next].every((id) => current.has(id))) return current;
      return next;
    });
  }, [tabItems, selected]);

  const focusTab = (target: Value) => {
    setFocusValue(target);
    if (activationMode === "automatic") setSelected(target);
    queueMicrotask(() => {
      const node = tabRefs.current.get(target);
      if (!node) return;
      // On web the tab is a real focusable element, so DOM focus is what moves
      // the caret; `setAccessibilityFocus` is an iOS/Android-only bridge call.
      if (isWebRenderer) {
        (node as unknown as { focus?: () => void }).focus?.();
        return;
      }
      const handle = findNodeHandle(node);
      if (typeof handle === "number") AccessibilityInfo.setAccessibilityFocus(handle);
    });
  };
  const moveFocus = (from: Value, intent: "next" | "previous" | "first" | "last") => {
    const target = getTabNavigationTarget(descriptors, from, intent, loop);
    if (target !== undefined) focusTab(target);
  };
  const markDrawn = slidingMark.measured || travel !== null || swiped;
  // Panel flexGrow preserves intrinsic height in auto-sized stacks; flex:1 collapsed it to zero.
  const hasPanels = renderPanels &&
    (children !== undefined || tabItems.some((item) => item.panel !== undefined));

  return (
    <View
      accessibilityLabel={label}
      style={[
        {
          direction,
          flexDirection: orientation === "vertical" ? "row" : "column",
          gap: spacing.md,
        },
        layoutStyle,
      ]}
    >
      <ScrollView
        ref={tabScroll}
        onLayout={event => setTabViewport(event.nativeEvent.layout.width)}
        onContentSizeChange={width => setTabContentWidth(width)}
        scrollEventThrottle={16}
        onScroll={event => {
          tabOffset.current = event.nativeEvent.contentOffset.x;
          if (scrollTarget.current !== null && Math.abs(tabOffset.current - scrollTarget.current) < 1) scrollTarget.current = null;
        }}
        onScrollBeginDrag={() => { scrollTarget.current = null; }}
        onScrollEndDrag={() => { scrollTarget.current = null; }}
        onMomentumScrollEnd={() => { scrollTarget.current = null; }}
        nativeID={id}
        accessibilityLabel={label}
        accessibilityRole="tablist"
        horizontal={orientation === "horizontal"}
        scrollEnabled={scrollable && !fitted}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        // RN's horizontal ScrollView grows and shrinks (1/1) on the parent's column axis, so Tabs given a height shared it
        // with the panel and the row stretched (다에리, 2026-12-23). The row keeps its own height; the panel takes the rest.
        style={orientation === "horizontal" ? { flexGrow: 0, flexShrink: 0 } : undefined}
        contentContainerStyle={[
          {
            borderBottomColor: orientation === "horizontal" && mark.listDivider
              ? resolveColorReference(tabsRecipe.colors.divider, theme.palette)
              : undefined,
            borderBottomWidth: orientation === "horizontal" && mark.listDivider
              ? tabsRecipe.indicatorHeight / 2
              : 0,
            borderEndColor: orientation === "vertical" && mark.listDivider
              ? resolveColorReference(tabsRecipe.colors.divider, theme.palette)
              : undefined,
            borderEndWidth: orientation === "vertical" && mark.listDivider
              ? tabsRecipe.indicatorHeight / 2
              : 0,
            // The filled pill keeps tabsRecipe.gap between tabs so neighbouring pills never touch.
            gap: filled ? tabsRecipe.gap : undefined,
            direction,
            // Growing in the scroll view's row spans the viewport like Web .hjm-tabs__list, so the divider does not end
            // after the last tab (2026-10-17 review N7). A measured minimum width drew it short first (2026-12-23).
            flexGrow: fitted || orientation === "horizontal" ? 1 : 0,
            flexDirection: orientation === "vertical" ? "column" : "row",
          },
        ]}
      >
        {slidingMark.measured ? <PhysicalLayer><Animated.View testID="hjm-tabs-mark" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{
          ...slidingMark.style,
          ...(filled && mark.background
            ? { borderRadius: theme.tokens.radius[mark.radius], backgroundColor: resolveColorReference(mark.background, theme.palette) }
            : { backgroundColor: resolveColorReference(tabsRecipe.colors.indicator, theme.palette) }),
        }} /></PhysicalLayer> : null}
        {travel || swiped ? <PhysicalLayer><Animated.View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{
          // The filled pill spans the tab height and moves behind the labels (rendered before the tabs).
          ...(filled && mark.background
            ? { position: "absolute", top: 0, bottom: 0, borderRadius: theme.tokens.radius[mark.radius], backgroundColor: resolveColorReference(mark.background, theme.palette) }
            : { position: "absolute", bottom: 0, height: appearance === "gooey" ? tabsRecipe.gooeyIndicatorHeight : tabsRecipe.indicatorHeight, borderRadius: theme.tokens.radius.full, backgroundColor: resolveColorReference(tabsRecipe.colors.indicator, theme.palette) }),
          left: swipePosition ? swipeX : travel!.progress.interpolate({ inputRange: [...travel!.recipe.input], outputRange: [...travel!.recipe.x] }),
          width: swipePosition ? swipeWidth : travel!.progress.interpolate({ inputRange: [...travel!.recipe.input], outputRange: [...travel!.recipe.width] }),
        }} /></PhysicalLayer> : null}
        {tabItems.map((item) => {
          const active = selected === item.id;
          // Ink on a pill waits for the pill; ink over a line changes with the choice.
          const painted = filled ? slidingMark.isPainted(item.id) : active;
          return (
            <PressableSurface
              key={item.id}
              press="control"
              scrollAware={scrollable && !fitted}
              onLayout={slidingMark.onItemLayout(item.id)}
              nativeID={id ? getTabId(id, item.id) : undefined}
              role={Platform.OS === "ios" ? "button" : "tab"}
              ref={(node) => {
                if (node) tabRefs.current.set(item.id, node);
                else tabRefs.current.delete(item.id);
              }}
              accessibilityActions={[
                { name: "activate" },
                { name: "increment" },
                { name: "decrement" },
              ]}
              accessibilityLabel={
                item.badge
                  ? `${item.label}, ${item.badgeAccessibilityLabel ?? item.badge}`
                  : item.label
              }
              accessibilityRole="tab"
              accessibilityState={{ disabled: item.disabled === true, selected: active }}
              {...webOnly(webTabProps({
                selected: active,
                disabled: item.disabled === true,
                // aria-controls must name a rendered panel; a Tabs without
                // panels has nothing for it to point at.
                controls: id && hasPanels ? getTabPanelId(id, item.id, panelMode) : undefined,
                focused: focusValue === item.id,
                orientation,
                direction,
                onActivate: () => {
                  setFocusValue(item.id);
                  setSelected(item.id);
                },
                onMoveFocus: (intent) => moveFocus(item.id, intent),
              }))}
              disabled={item.disabled}
              onAccessibilityAction={(event) => {
                if (item.disabled) return;
                const action = event.nativeEvent.actionName;
                if (action === "activate") setSelected(item.id);
                else if (action === "increment") moveFocus(item.id, "next");
                else if (action === "decrement") moveFocus(item.id, "previous");
              }}
              onFocus={() => {
                if (item.disabled) return;
                setFocusValue(item.id);
                if (activationMode === "automatic") setSelected(item.id);
              }}
              onPress={() => {
                if (item.disabled) return;
                setFocusValue(item.id);
                setSelected(item.id);
              }}
              style={({ pressed }) => [
                minimumTargetStyle,
                {
                  alignItems: "center",
                  backgroundColor: pressed
                    ? resolveColorReference(tabsRecipe.states.pressedBackground, theme.palette)
                    : filled && active && mark.background && !markDrawn
                      ? resolveColorReference(mark.background, theme.palette)
                      : "transparent",
                  ...(filled && mark.radius ? { borderRadius: theme.tokens.radius[mark.radius] } : {}),
                  direction,
                  flex: fitted ? 1 : undefined,
                  flexDirection: "row",
                  gap: tabsRecipe.gap,
                  justifyContent: "center",
                  minHeight: sizeContract.minHeight,
                  opacity: item.disabled ? tabsRecipe.states.disabledOpacity : 1,
                  paddingHorizontal: sizeContract.paddingHorizontal,
                  position: "relative",
                },
              ]}
            >
              {item.renderLeading ? (
                <View
                  accessibilityElementsHidden
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                >
                  {item.renderLeading({
                    selected: active,
                    disabled: item.disabled === true,
                    color: resolveColorReference(
                      painted ? mark.selectedContent : tabsRecipe.colors.idle,
                      theme.palette,
                    ),
                    size: glyph[tabsRecipe.icon.glyph],
                  })}
                </View>
              ) : null}
              <Text
              fontRole="ui"
                align="center"
                style={{
                  color: resolveColorReference(
                    painted ? mark.selectedContent : tabsRecipe.colors.idle,
                    theme.palette,
                  ),
                  fontWeight: active
                    ? tabsRecipe.label.selectedFontWeight
                    : tabsRecipe.label.fontWeight,
                }}
                variant={sizeContract.textVariant}
              >
                {item.label}
              </Text>
              {item.badge ? (
                <View
                  accessible={false}
                  style={{
                    backgroundColor: colors.bg,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.xs,
                  }}
                >
                  <Text align="center" tone="brand" variant="caption">{item.badge}</Text>
                </View>
              ) : null}
              {active && !filled && !markDrawn ? (
                <View
                  accessibilityElementsHidden
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    backgroundColor: resolveColorReference(
                      tabsRecipe.colors.indicator,
                      theme.palette,
                    ),
                    ...(orientation === "horizontal"
                      ? {
                          bottom: -tabsRecipe.indicatorHeight / 2,
                          height: tabsRecipe.indicatorHeight,
                          left: 0,
                          right: 0,
                        }
                      : {
                          bottom: 0,
                          end: -tabsRecipe.indicatorHeight / 2,
                          top: 0,
                          width: tabsRecipe.indicatorHeight,
                        }),
                    position: "absolute",
                  }}
                />
              ) : null}
            </PressableSurface>
          );
        })}
      </ScrollView>
      {hasPanels ? panelMode === "dynamic" ? (
        <View
          accessibilityLabel={tabItems.find((item) => item.id === selected)?.panelAccessibilityLabel}
          accessibilityLabelledBy={id ? getTabId(id, selected) : undefined}
          nativeID={id ? getDynamicTabPanelId(id) : undefined}
          importantForAccessibility="yes"
          role="tabpanel"
          style={{ flexGrow: 1, flexShrink: 1 }}
        >
          {tabItems.find((item) => item.id === selected)?.panel ?? children?.(selected)}
        </View>
      ) : tabItems.map((item) => {
        const active = item.id === selected;
        const mounted = mountPolicy === "always" ||
          (mountPolicy === "visited" && (visited.has(item.id) || active)) ||
          (mountPolicy === "active" && active);
        if (!mounted) return null;
        return (
          <View
            key={item.id}
            accessibilityLabel={item.panelAccessibilityLabel}
            accessibilityLabelledBy={id ? getTabId(id, item.id) : undefined}
            nativeID={id ? getTabPanelId(id, item.id) : undefined}
            importantForAccessibility={active ? "yes" : "no-hide-descendants"}
            role="tabpanel"
            style={{ display: active ? "flex" : "none", flexGrow: 1, flexShrink: 1 }}
          >
            {item.panel ?? children?.(item.id)}
          </View>
        );
      }) : null}
    </View>
  );
}

export type BottomNavigationIconRenderProps<
  Key extends string = string,
  IconName extends string = string,
> = Readonly<{
  item: ResolvedBottomNavigationItemDescriptor<Key, IconName>;
  name: IconName;
  selected: boolean;
  color: string;
  size: number;
  strokeWidth: number;
}>;

export type BottomNavigationBadgeRenderProps<
  Key extends string = string,
  IconName extends string = string,
> = Readonly<{
  item: ResolvedBottomNavigationItemDescriptor<Key, IconName>;
  badge: ResolvedBottomNavigationCounterBadge;
  count: number;
  max?: number;
  selected: boolean;
}>;

export type BottomNavigationProps<
  Key extends string = string,
  IconName extends string = string,
> = Readonly<{
  descriptor: BottomNavigationDescriptor<Key, IconName>;
  onActivate: (activation: BottomNavigationActivation<Key>) => void;
  /** Optional router adapter for tabLongPress or an equivalent intent. */
  onLongActivate?: (activation: BottomNavigationActivation<Key>) => void;
  renderIcon: (props: BottomNavigationIconRenderProps<Key, IconName>) => ReactNode;
  /** Product badge adapter; its subtree remains hidden from accessibility. */
  renderBadge?: (props: BottomNavigationBadgeRenderProps<Key, IconName>) => ReactNode;
  getItemTestID?: (
    item: ResolvedBottomNavigationItemDescriptor<Key, IconName>,
  ) => string | undefined;
  /**
   * Centered sibling action. Pair with `distribution: "center-gap"`; in a capsule it sits beside the destinations,
   * or among them with `configuration.primaryActionPlacement: "inline"`.
   */
  primaryAction?: ReactNode;
  /**
   * Capsule only: a separate round control before the capsule (for example "back to home"). HJM draws the round
   * frame in the capsule's paint and height; pass an icon-only `IconButton` (it carries the accessible name).
   */
  leadingAction?: ReactNode;
  /**
   * Capsule only: the material the capsule is made of, drawn behind its destinations in place of the opaque surface, its
   * line and its shadow (a system glass view, for example). It fills the capsule and owns its own edge. Unreleased
   * (2027-01-01, Unairplane): HJM does not depend on a glass library, so the product hands the view over.
   */
  renderSurface?: () => ReactNode;
  configuration?: BottomNavigationConfiguration;
  safeAreaBottom?: number;
  /**
   * `inline` (default) takes its own height in the host layout, as a navigator tab bar does. `overlay` pins the
   * bar to the bottom of its host over the screens, so content scrolls behind a floating bar, and publishes the
   * covered height to the nearest BottomNavigationInsetProvider (ScreenLayout pads by it). Native only: the Web
   * bar is always `position: fixed`, i.e. always an overlay.
   */
  placement?: "inline" | "overlay";
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
        }>;

function useBottomNavigationKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setVisible(false));
    // The keyboard can go between the render that read it and this subscription (the screen left with it open); without
    // this the bar would stay hidden until the next keyboard.
    setVisible(Keyboard.isVisible());
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/** Router-owned persistent destinations; activation emits intent without mutating selection. */
export function BottomNavigation<
  Key extends string = string,
  IconName extends string = string,
>({
  descriptor,
  onActivate,
  onLongActivate,
  renderIcon,
  renderBadge,
  getItemTestID,
  primaryAction,
  leadingAction,
  renderSurface,
  configuration = {},
  safeAreaBottom = 0,
  placement = "inline",
  layoutStyle,
  ...removedProps
}: BottomNavigationProps<Key, IconName>) {
  assertNoRemovedStyleProps("BottomNavigation", removedProps, ["style", "surfaceStyle", "listStyle", "primaryActionStyle"]);
  const resolved = resolveBottomNavigationDescriptor(descriptor);
  if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) {
    throw new RangeError("BottomNavigation safeAreaBottom must be non-negative");
  }
  if (placement !== "inline" && placement !== "overlay") {
    throw new TypeError(`Unsupported BottomNavigation placement: ${String(placement)}`);
  }
  const theme = useHjmNativeTheme();
  const presentation = resolveBottomNavigationConfiguration(
    {
      ...configuration,
      direction: configuration.direction ?? theme.environment.direction,
    },
    resolved.items.length,
  );
  validateBottomNavigationProminence(resolved.items, presentation);
  const hasLeadingAction = leadingAction !== undefined && leadingAction !== null && leadingAction !== false;
  validateBottomNavigationLeadingAction(hasLeadingAction, presentation);
  const capsule = presentation.presentation === "capsule";
  if (renderSurface && !capsule) throw new TypeError("BottomNavigation renderSurface requires the capsule presentation");
  const inlinePrimaryAction = capsule && presentation.primaryActionPlacement === "inline" && primaryAction
    ? primaryAction : null;
  const inlineActionIndex = resolveBottomNavigationInlineActionIndex(resolved.items.length);
  const tile = presentation.selection === "tile";
  const tileRecipe = bottomNavigationRecipe.selectionTile;
  const raised = tile && presentation.surface === "raised";
  const raisedRecipe = bottomNavigationRecipe.raisedSurface;
  // Hidden labels keep the item's accessibilityLabel; only the visible Text row is dropped.
  const labelsVisible = presentation.labels === "visible";
  const expandedLabels = theme.environment.textScale >= 1.5 || resolved.items.length > 4;
  // Controlled providers bake scale into Text's style, so the native multiplier
  // prop cannot enforce the recipe limit (BT-QA-021). Scope labels only; AX names stay.
  const labelTextScale = Math.min(theme.environment.textScale, bottomNavigationRecipe.largeText.maxFontSizeMultiplier);
  const keyboardVisible = useBottomNavigationKeyboardVisible();
  const density = bottomNavigationRecipe.density[presentation.density];
  const presentationRecipe =
    bottomNavigationRecipe.presentations[presentation.presentation];
  // Floating/capsule presentations own elevation; a flat bar must never gain
  // one just because a profile has a floating token. Keep router state outside.
  // The raised plank's lower edge is its elevation; a floating shadow under it reads as two objects.
  const surfaceShadow = presentationRecipe.shadow && !raised && !renderSurface
    ? theme.designProfile?.tokens.shadow.floating ?? presentationRecipe.shadow
    : null;
  const centerGap =
    bottomNavigationRecipe.distributions[presentation.distribution].centerGap;
  // `shape` reframes the floating surface (radius + inner padding); `standard` keeps the presentation recipe.
  const shapeRecipe = presentation.shape === "standard"
    ? null
    : bottomNavigationRecipe.shapes[presentation.shape];
  const surfaceRadius = shapeRecipe
    ? theme.tokens.radius[shapeRecipe.radius]
    : presentationRecipe.radius ? theme.tokens.radius[presentationRecipe.radius] : 0;
  const surfacePadding = shapeRecipe?.surfacePadding ?? 0;
  // A floating frame stands on its shadow; it takes a line in a dark theme, or where the profile has no shadow.
  const frameWidth = renderSurface ? 0 : "darkBorderWidth" in presentationRecipe
    ? resolveOverlayEdgeWidth(presentationRecipe, theme.environment.theme, surfaceShadow !== null && surfaceShadow.opacity > 0)
    : presentationRecipe.borderWidth;
  // The tile or capsule behind the current destination travels to the next one, as in Tabs.
  const listBorder = capsule ? frameWidth : 0;
  // The capsule's line comes out of its padding, so the bar is as tall in a dark theme as in a light one. Added outside, it
  // took 2pt from the screen above, and a launcher that just fitted four rows showed three in dark (2026-12-30 Utilverse QA).
  const capsulePadding = spacing.xxs - listBorder;
  const markFill = tile ? tileRecipe.selectedBackground : capsule ? bottomNavigationRecipe.selectionCapsule.background : null;
  const travellingMark = useSelectionIndicator({
    selected: resolved.selectedKey == null ? null : String(resolved.selectedKey),
    items: resolved.items.map(item => String(item.id)),
    motion: markFill ? theme.designProfile?.interactions.selectionMotion ?? tabsRecipe.defaults.selectionMotion : "none",
    // Items report from the list's outer edge; an absolute mark starts inside its border.
    resolveRect: rect => ({ ...rect, x: rect.x - listBorder, y: rect.y - listBorder }),
  });
  // Edge items follow the frame's inner curve: the frame radius minus its border and inner padding.
  const edgeItemRadius = Math.max(0, surfaceRadius - frameWidth - surfacePadding);
  const lift = presentation.iconEmphasis === "lift"
    ? bottomNavigationRecipe.icon.liftEmphasis
    : null;
  const middleIndex = resolved.items.length / 2 - 1;
  const leadingDiameter = density.itemMinHeight + spacing.xxs * 2;
  const idleColor = resolveColorReference(
    bottomNavigationRecipe.colors.idle,
    theme.palette,
  );
  const selectedIconColor = resolveColorReference(
    tile ? tileRecipe.selectedContent : capsule ? bottomNavigationRecipe.selectionCapsule.content : bottomNavigationRecipe.colors.selectedIcon,
    theme.palette,
  );
  const selectedLabelColor = resolveColorReference(
    tile ? tileRecipe.selectedContent : capsule ? bottomNavigationRecipe.selectionCapsule.content : bottomNavigationRecipe.colors.selectedLabel,
    theme.palette,
  );
  const pressedBackground = resolveColorReference(
    bottomNavigationRecipe.states.pressedBackground,
    theme.palette,
  );
  const surfaceBackground = resolveColorReference(
    raised ? raisedRecipe.background : tile ? (presentation.tone === "neutral" ? tileRecipe.neutralBackground : tileRecipe.background) : presentationRecipe.background,
    theme.palette,
  );
  const surfaceBorder = resolveColorReference(
    raised ? raisedRecipe.border : presentationRecipe.border,
    theme.palette,
  );
  const selectedDepthColor = raised
    ? resolveColorReference(raisedRecipe.selectedDepthColor, theme.palette)
    : undefined;
  const badgeMetrics = counterBadgeRecipe.sizes[bottomNavigationRecipe.badge.size];
  const badgeTone = counterBadgeRecipe.tones.danger;
  const badgeVariant = counterBadgeRecipe.variants[bottomNavigationRecipe.badge.variant];
  const [focusedKey, setFocusedKey] = useState<Key | null>(null);
  const destinationRefs = useRef(new Map<Key, ComponentRef<typeof Pressable>>());
  const keyboardFocusKey = resolved.items.some(item => item.id === focusedKey && !item.disabled)
    ? focusedKey : resolved.selectedKey ?? resolved.items.find(item => !item.disabled)?.id;
  const iconSize = presentation.iconSize === "standard"
    ? glyph[density.icon]
    : bottomNavigationRecipe.iconSizes[presentation.iconSize];
  const prominentRecipe = bottomNavigationRecipe.prominentDestination;
  // Lifting by (diameter - indicator height) keeps the prominent label on the other labels' line; an app-icon
  // slot taller than the indicator minimum raises that height.
  const prominentLift = prominentRecipe.diameter - Math.max(bottomNavigationRecipe.indicator.minHeight, iconSize);
  // The lifted circle extends beyond the bar: overlays report it, while inline bars reserve it in flow.
  const prominentOverflow = resolved.items.some((item) => item.prominent)
    ? Math.max(0, prominentLift - density.padding - presentationRecipe.outerPaddingTop)
    : 0;
  const prominentShadow = theme.designProfile?.tokens.shadow.floating ?? prominentRecipe.shadow;
  const hiddenForKeyboard = presentation.keyboardBehavior === "hide" && keyboardVisible;
  const overlay = placement === "overlay";
  const reportInset = useContext(BottomNavigationInsetReporterContext);
  const reselection = useContext(NavigationReselectContext);
  const activate = (key: Key) => {
    const activation = resolveBottomNavigationActivation(descriptor, key);
    if (!activation) return;
    if (activation.reason === "reselect") reselection?.reselect(String(key));
    onActivate(activation);
  };
  const [measuredHeight, setMeasuredHeight] = useState(0);
  // Read and reported before the first paint: from onLayout alone a footer stood under the bar and then rose (2026-12-23).
  const barRef = useRef<ComponentRef<typeof View>>(null);
  useMeasureBeforePaint(barRef, overlay && measuredHeight === 0, ({ height }) => setMeasuredHeight(height));
  useLayoutEffect(() => {
    if (!reportInset || !overlay) return;
    reportInset(hiddenForKeyboard || measuredHeight === 0 ? 0 : measuredHeight + prominentOverflow);
    return () => reportInset(0);
  }, [reportInset, overlay, hiddenForKeyboard, measuredHeight, prominentOverflow]);

  if (hiddenForKeyboard) return null;

  return (
    <View
      ref={barRef}
      pointerEvents={overlay ? "box-none" : undefined}
      onLayout={overlay ? (event) => setMeasuredHeight(event.nativeEvent.layout.height) : undefined}
      style={[
        {
          ...(overlay ? { bottom: 0, left: 0, position: "absolute" as const, right: 0 } : {}),
          backgroundColor:
            presentation.presentation === "bar" ? surfaceBackground : "transparent",
          direction: presentation.direction,
          paddingBottom:
            safeAreaBottom + bottomNavigationRecipe.safeArea.minimumBottomPadding,
          paddingHorizontal: presentationRecipe.outerPaddingHorizontal,
          // Reserve the circle inside the painted box: margin exposed the scene as a strip below the footer.
          paddingTop: presentationRecipe.outerPaddingTop + (overlay ? 0 : prominentOverflow),
          width: "100%",
        },
        layoutStyle,
      ]}
    >
      <View
        style={[
          {
            alignSelf: "center",
            flexDirection: capsule ? "row" : "column",
            alignItems: capsule ? "center" : undefined,
            gap: capsule ? spacing.xs : 0,
            backgroundColor: capsule ? "transparent" : surfaceBackground,
            borderColor: surfaceBorder,
            borderRadius: surfaceRadius,
            // RN's per-edge zero overrides borderWidth and erased floating's all-edge frame.
            // Capsule's own list paints its border; bar/floating keep the recipe top edge here.
            borderTopWidth:
              capsule ? 0 : frameWidth,
            borderWidth:
              presentation.presentation === "floating" ? frameWidth : 0,
            // Per-edge width after borderWidth: only the lower edge thickens into the plank side.
            ...(raised ? { borderBottomWidth: raisedRecipe.depth } : {}),
            ...(surfaceShadow ? resolveNativeShadowElevation(surfaceShadow, theme.designProfile !== undefined, 8) : { elevation: 0 }),
            maxWidth: presentationRecipe.maxWidth ?? undefined,
            position: "relative",
            shadowColor: surfaceShadow?.color,
            shadowOffset: surfaceShadow
              ? { width: 0, height: surfaceShadow.offsetY }
              : undefined,
            shadowOpacity: surfaceShadow?.opacity,
            shadowRadius: surfaceShadow?.radius,
            width: "100%",
          },
        ]}
      >
        {hasLeadingAction ? (
          <View
            testID="hjm-bottom-navigation-leading-action"
            style={{
              alignItems: "center",
              backgroundColor: surfaceBackground,
              borderColor: surfaceBorder,
              borderRadius: theme.tokens.radius[bottomNavigationRecipe.leadingAction.radius],
              borderWidth: frameWidth,
              flexShrink: 0,
              // Same height as the capsule list: destination min height + xxs around it, the line included.
              height: leadingDiameter,
              justifyContent: "center",
              width: leadingDiameter,
              ...(surfaceShadow ? resolveNativeShadowElevation(surfaceShadow, theme.designProfile !== undefined, 8) : { elevation: 0 }),
              shadowColor: surfaceShadow?.color,
              shadowOffset: surfaceShadow ? { width: 0, height: surfaceShadow.offsetY } : undefined,
              shadowOpacity: surfaceShadow?.opacity,
              shadowRadius: surfaceShadow?.radius,
            }}
          >
            {leadingAction}
          </View>
        ) : null}
        <View
          accessibilityLabel={resolved.accessibilityLabel}
          accessibilityRole="tablist"
          style={[
            {
              alignItems: capsule ? "stretch" : "flex-start",
              direction: presentation.direction,
              flexDirection: "row",
              width: capsule ? undefined : "100%",
              maxWidth: presentationRecipe.contentMaxWidth ?? undefined,
              alignSelf: capsule ? undefined : "center",
              flex: capsule ? 1 : undefined,
              minWidth: 0,
              padding: tile ? tileRecipe.padding : capsule ? capsulePadding : surfacePadding,
              gap: tile ? tileRecipe.gap : 0,
              backgroundColor: capsule && !renderSurface ? surfaceBackground : undefined,
              borderRadius: capsule ? radius.full : undefined,
              borderWidth: capsule ? frameWidth : 0,
              borderColor: surfaceBorder,
            },
          ]}
        >
          {renderSurface ? <View testID="hjm-bottom-navigation-surface" pointerEvents="none" accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants" style={{ bottom: 0, left: 0, position: "absolute", right: 0, top: 0 }}>{renderSurface()}</View> : null}
          {travellingMark.measured && markFill ? <PhysicalLayer><Animated.View testID="hjm-bottom-navigation-mark" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{
            ...travellingMark.style,
            // Over the product's own material an opaque fill would be a hole in the glass; the ink at a low strength stays part of it.
            ...(renderSurface ? { backgroundColor: theme.palette.theme.text, opacity: theme.environment.theme === "dark" ? 0.18 : 0.08 }
              : { backgroundColor: resolveColorReference(markFill, theme.palette) }),
            borderRadius: tile ? theme.tokens.radius[tileRecipe.radius] : radius.full,
            ...(raised ? { borderBottomWidth: raisedRecipe.selectedDepth, borderBottomColor: selectedDepthColor } : {}),
          }} /></PhysicalLayer> : null}
          {resolved.items.map((item, index) => {
            const selected = item.id === resolved.selectedKey;
            // Ink over a filled mark changes when the mark arrives.
            const inked = markFill ? travellingMark.isPainted(String(item.id)) : selected;
            const focused = focusedKey === item.id;
            const sourceBadge = descriptor.items[index]?.badge;
            return (
              <Fragment key={item.id}>
              {inlinePrimaryAction && index === inlineActionIndex ? (
                <View
                  key="hjm-inline-primary-action"
                  style={{ alignItems: "center", alignSelf: "center", flexShrink: 0, justifyContent: "center", paddingHorizontal: spacing.xxs }}
                >
                  {inlinePrimaryAction}
                </View>
              ) : null}
              <PressableSurface
                key={item.id}
                press="control"
                onLayout={travellingMark.onItemLayout(String(item.id))}
                // React Native maps `tab` to UIAccessibilityTraitNone on iOS
                // (RCTViewManager.m), so `accessibilityRole` alone leaves the
                // item with no trait: VoiceOver reads the name and never says
                // it can be activated. Same branch `Tabs` above already uses.
                role={Platform.OS === "ios" ? "button" : "tab"}
                accessibilityLabel={item.resolvedAccessibilityLabel}
                accessibilityRole="tab"
                accessibilityState={{ disabled: item.disabled, selected }}
                ref={node => { if (node) destinationRefs.current.set(item.id, node); else destinationRefs.current.delete(item.id); }}
                // RN Web omits accessibilityState.selected. Share Tabs' DOM state and
                // manual keyboard activation; arrow focus must not navigate routes by itself.
                {...webOnly(webTabProps({ selected, disabled: item.disabled, controls: undefined,
                  focused: keyboardFocusKey === item.id, orientation: "horizontal", direction: presentation.direction,
                  onActivate: () => activate(item.id),
                  onMoveFocus: intent => {
                    const target = getTabNavigationTarget(resolved.items, item.id, intent, tabsBehaviorDefaults.loop);
                    if (target === undefined) return;
                    setFocusedKey(target);
                    queueMicrotask(() => (destinationRefs.current.get(target) as unknown as { focus?: () => void } | undefined)?.focus?.());
                  },
                }))}
                disabled={item.disabled}
                onBlur={() => {
                  setFocusedKey((current) => current === item.id ? null : current);
                }}
                onFocus={() => setFocusedKey(item.id)}
                onLongPress={onLongActivate
                  ? () => {
                      const activation = resolveBottomNavigationActivation(
                        descriptor,
                        item.id,
                      );
                      if (activation) onLongActivate(activation);
                    }
                  : undefined}
                onPress={() => activate(item.id)}
                testID={getItemTestID?.(item)}
                style={({ pressed }) => [
                  minimumTargetStyle,
                  {
                    alignItems: "center",
                    backgroundColor: pressed && !(tile && selected) ? pressedBackground
                      : selected && markFill && !travellingMark.measured ? resolveColorReference(markFill, theme.palette) : "transparent",
                    borderRadius: tile ? theme.tokens.radius[tileRecipe.radius] : capsule ? radius.full : theme.tokens.radius.lg,
                    // Every raised tile reserves the edge so selection never shifts icon/label rows.
                    // The translucent edge composites over the brand fill, darkening it.
                    ...(raised ? {
                      borderBottomWidth: raisedRecipe.selectedDepth,
                      borderBottomColor: selected && !travellingMark.measured ? selectedDepthColor : "transparent",
                    } : {}),
                    // Floating edge items touch the frame. Their pressed fill must follow its
                    // inner curve; the smaller generic radius painted over the border in Spint.
                    // Match corners instead of clipping the whole surface (which clips shadows/focus).
                    ...(presentation.presentation === "floating" && !tile ? {
                      ...(index === 0 ? {
                        borderTopStartRadius: edgeItemRadius,
                        borderBottomStartRadius: edgeItemRadius,
                      } : {}),
                      ...(index === resolved.items.length - 1 ? {
                        borderTopEndRadius: edgeItemRadius,
                        borderBottomEndRadius: edgeItemRadius,
                      } : {}),
                    } : {}),
                    flexDirection: capsule && !expandedLabels ? "row" : "column",
                    // The selected capsule item widens to fit its label; with labels hidden there is nothing to fit,
                    // and widening would only move the other tap targets on every selection.
                    flex: capsule && selected && labelsVisible && !expandedLabels ? 2 : 1,
                    flexShrink: 1,
                    gap: density.gap,
                    // Icon-only items center the indicator instead of leaving an empty label row.
                    justifyContent: capsule || !labelsVisible ? "center" : "flex-start",
                    marginEnd: index === middleIndex ? centerGap : 0,
                    minHeight: density.itemMinHeight,
                    minWidth: capsule ? 44 : density.itemMinWidth,
                    opacity: item.disabled
                      ? bottomNavigationRecipe.states.disabledOpacity
                      : 1,
                    outlineColor: focused
                      ? resolveColorReference(
                          bottomNavigationRecipe.states.focus.color,
                          theme.palette,
                        )
                      : "transparent",
                    outlineOffset: focused
                      ? bottomNavigationRecipe.states.focus.offset
                      : 0,
                    outlineStyle: focused ? "solid" : undefined,
                    outlineWidth: focused
                      ? bottomNavigationRecipe.states.focus.width
                      : 0,
                    padding: density.padding,
                  },
                ]}
              >
                <View
                  accessibilityElementsHidden
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  style={item.prominent ? {
                    alignItems: "center",
                    backgroundColor: resolveColorReference(prominentRecipe.background, theme.palette),
                    borderRadius: prominentRecipe.diameter / 2,
                    height: prominentRecipe.diameter,
                    justifyContent: "center",
                    marginTop: -prominentLift,
                    position: "relative",
                    width: prominentRecipe.diameter,
                    ...resolveNativeShadowElevation(prominentShadow, theme.designProfile !== undefined, 8),
                    shadowColor: prominentShadow.color,
                    shadowOffset: { width: 0, height: prominentShadow.offsetY },
                    shadowOpacity: prominentShadow.opacity,
                    shadowRadius: prominentShadow.radius,
                  } : {
                    alignItems: "center",
                    borderRadius: theme.tokens.radius[bottomNavigationRecipe.indicator.radius],
                    borderWidth: bottomNavigationRecipe.indicator.borderWidth,
                    justifyContent: "center",
                    minHeight: bottomNavigationRecipe.indicator.minHeight,
                    minWidth: bottomNavigationRecipe.indicator.minWidth,
                    position: "relative",
                    transform: [
                      // `lift` raises the selected icon (and its badge) on top of the shared selected scale.
                      ...(lift && selected ? [{ translateY: lift.translateY }] : []),
                      {
                        scale: selected
                          ? bottomNavigationRecipe.icon.selectedEmphasis.scale.selected
                          : bottomNavigationRecipe.icon.selectedEmphasis.scale.idle,
                      },
                    ],
                  }}
                >
                  {(() => {
                    const ink = item.prominent
                      ? resolveColorReference(prominentRecipe.content, theme.palette)
                      : inked ? selectedIconColor : idleColor;
                    const icon = renderIcon({
                      item,
                      name: item.icon.name,
                      selected,
                      color: ink,
                      size: item.prominent ? glyph[prominentRecipe.icon] : iconSize,
                      strokeWidth: selected
                        ? bottomNavigationRecipe.icon.selectedEmphasis.strokeWidth.selected
                        : bottomNavigationRecipe.icon.selectedEmphasis.strokeWidth.idle,
                    });
                    // Lift dims idle artwork only: the counter badge is a sibling and keeps full contrast, and the
                    // prominent circle keeps its full brand fill (prominentDestination).
                    return <IconInkProvider color={ink}>{lift && !item.prominent && !selected
                      ? <View style={{ opacity: lift.idleOpacity }}>{icon}</View>
                      : icon}</IconInkProvider>;
                  })()}
                  {item.badge && sourceBadge ? (
                    <View
                      accessibilityElementsHidden
                      accessible={false}
                      importantForAccessibility="no-hide-descendants"
                      style={{
                        end: (item.badge.dot ? bottomNavigationRecipe.badge.dotAnchor : bottomNavigationRecipe.badge.anchor).inlineEnd,
                        position: "absolute",
                        top: (item.badge.dot ? bottomNavigationRecipe.badge.dotAnchor : bottomNavigationRecipe.badge.anchor).blockStart,
                      }}
                    >
                      {renderBadge ? renderBadge({
                        item,
                        badge: item.badge,
                        count: sourceBadge.count,
                        ...(sourceBadge.max === undefined ? {} : { max: sourceBadge.max }),
                        selected,
                      }) : item.badge.dot ? (
                        // Same mark as CounterBadge `dot`: dotSize outer edge with the floating ring drawn inside it.
                        <View
                          testID="hjm-bottom-navigation-badge-dot"
                          style={{
                            backgroundColor: resolveColorReference(badgeTone.background, theme.palette),
                            borderColor: badgeVariant.border
                              ? resolveColorReference(badgeVariant.border, theme.palette)
                              : "transparent",
                            borderRadius: radius.full,
                            borderWidth: badgeVariant.borderWidth,
                            height: counterBadgeRecipe.dotSize,
                            width: counterBadgeRecipe.dotSize,
                          }}
                        />
                      ) : (
                        <View
                          style={{
                            alignItems: "center",
                            backgroundColor: resolveColorReference(
                              badgeTone.background,
                              theme.palette,
                            ),
                            borderColor: badgeVariant.border
                              ? resolveColorReference(badgeVariant.border, theme.palette)
                              : "transparent",
                            borderRadius: theme.tokens.radius[counterBadgeRecipe.radius],
                            borderWidth: badgeVariant.borderWidth,
                            justifyContent: "center",
                            minHeight: badgeMetrics.height,
                            minWidth: badgeMetrics.minWidth,
                            paddingHorizontal: badgeMetrics.paddingHorizontal,
                          }}
                        >
                          <Text
                            accessible={false}
                            align="center"
                            style={{
                              color: resolveColorReference(badgeTone.content, theme.palette),
                              fontWeight: counterBadgeRecipe.fontWeight,
                            }}
                            variant={badgeMetrics.textVariant}
                          >
                            {item.badge.visibleLabel}
                          </Text>
                        </View>
                      )}
                    </View>
                  ) : null}
                </View>
                {labelsVisible && (!capsule || expandedLabels || selected) && <HjmNativeProvider
                  textScale={labelTextScale}
                ><Text
                  align="center"
                  allowFontScaling={bottomNavigationRecipe.largeText.allowFontScaling}
                  maxFontSizeMultiplier={
                    bottomNavigationRecipe.largeText.maxFontSizeMultiplier
                  }
                  style={{
                    color: inked ? selectedLabelColor : idleColor,
                    flexShrink: 1,
                    fontWeight: selected
                      ? bottomNavigationRecipe.label.selectedFontWeight
                      : bottomNavigationRecipe.label.fontWeight,
                    minWidth: 0,
                  }}
                  variant={density.label}
                >
                  {item.label}
                </Text></HjmNativeProvider>}
              </PressableSurface>
              </Fragment>
            );
          })}
        </View>
        {primaryAction && !inlinePrimaryAction ? (
          <View
            pointerEvents="box-none"
            style={[
              {
                alignItems: "center",
                bottom: 0,
                justifyContent: "center",
                left: 0,
                position: "absolute",
                right: 0,
                top: 0,
              },
              // Keep creation outside route destinations; absolute center placement overlaps capsule labels.
              capsule ? { position: "relative", left: undefined, right: undefined, top: undefined, bottom: undefined, flexShrink: 0 } : undefined,
            ]}
          >
            {primaryAction}
          </View>
        ) : null}
      </View>
    </View>
  );
}

type TopBarActionHostProps = Omit<
  PressableProps,
  | "accessible"
  | "accessibilityLabel"
  | "accessibilityRole"
  | "accessibilityState"
  | "children"
  | "disabled"
  | "onPress"
  | "role"
  | "style"
>;

export type TopBarActionControlProps = TopBarActionHostProps & Readonly<{
  accessible: true;
  accessibilityLabel: string;
  accessibilityRole: "button" | "link";
  accessibilityState: NonNullable<PressableProps["accessibilityState"]>;
  children: ReactNode;
  disabled: boolean;
  onPress: NonNullable<PressableProps["onPress"]>;
  role: "button" | "link";
  style: NonNullable<PressableProps["style"]>;
}>;

export type TopBarLinkRenderProps = TopBarActionControlProps & Readonly<{
  destination: LinkDestination;
}>;

type TopBarActionBaseProps = TopBarActionHostProps & Readonly<{
  /** Visible micro copy and the default accessible name; products own localization. */
  label: string;
  accessibilityLabel?: string;
  accessibilityState?: PressableProps["accessibilityState"];
  children: ReactNode;
  disabled?: boolean;
  /** Back/close affordances may keep the product label accessibility-only. */
  labelVisibility?: "visible" | "accessibility-only";
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
  }>;

type TopBarButtonActionProps = TopBarActionBaseProps & Readonly<{
  intent?: "button";
  onPress: NonNullable<PressableProps["onPress"]>;
  destination?: never;
  onNavigate?: never;
  renderAction?: (props: TopBarActionControlProps) => ReactElement;
  renderLink?: never;
}>;

type TopBarLinkActionProps = TopBarActionBaseProps & Readonly<{
  intent: "link";
  destination: LinkDestination;
  /** Optional when the router adapter owns activation (for example Expo Router `Link`). */
  onNavigate?: (destination: LinkDestination) => void | Promise<void>;
  onPress?: never;
  renderAction?: never;
  renderLink?: (props: TopBarLinkRenderProps) => ReactElement;
}>;

export type TopBarActionProps = TopBarButtonActionProps | TopBarLinkActionProps;

/** Recipe-owned icon-over-micro-label action for Native screen chrome. */
export function TopBarAction(props: TopBarActionProps) {
  const {
    label,
    accessibilityLabel,
    accessibilityState,
    children,
    disabled = false,
    labelVisibility = "visible",
    layoutStyle,
    ...intentAndHostProps
  } = props;
  assertNoRemovedStyleProps("TopBarAction", props, ["style", "labelStyle"]);
  if (!label.trim()) throw new TypeError("TopBarAction label must not be empty");
  const resolvedAccessibilityLabel = accessibilityLabel ?? label;
  if (!resolvedAccessibilityLabel.trim()) {
    throw new TypeError("TopBarAction accessibilityLabel must not be empty");
  }
  if (children === undefined || children === null || children === false) {
    throw new TypeError("TopBarAction requires icon or visual children");
  }
  const theme = useHjmNativeTheme();
  const intent = props.intent ?? "button";
  const hostProps: TopBarActionHostProps = intent === "link"
    ? (() => {
        const { intent: _intent, destination: _destination, onNavigate: _onNavigate, renderLink: _renderLink, ...rest } = intentAndHostProps as Omit<TopBarLinkActionProps, keyof TopBarActionBaseProps> & TopBarActionHostProps;
        return rest;
      })()
    : (() => {
        const { intent: _intent, onPress: _onPress, renderAction: _renderAction, ...rest } = intentAndHostProps as Omit<TopBarButtonActionProps, keyof TopBarActionBaseProps> & TopBarActionHostProps;
        return rest;
      })();
  const handlePress: NonNullable<PressableProps["onPress"]> = (event) => {
    if (disabled) return;
    if (props.intent === "link") {
      void props.onNavigate?.(props.destination);
    } else {
      props.onPress(event);
    }
  };
  const controlProps: TopBarActionControlProps = {
    ...hostProps,
    hitSlop: topBarRecipe.action.hitSlop,
    accessible: true,
    accessibilityLabel: resolvedAccessibilityLabel,
    accessibilityRole: intent,
    accessibilityState: { ...accessibilityState, disabled },
    children: (
      <>
        <View
          accessibilityElementsHidden
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
        >
          {children}
        </View>
        {labelVisibility === "visible" ? (
          <Text
            accessible={false}
            style={[
              {
                color: resolveColorReference(topBarRecipe.actionLabel.color, theme.palette),
                fontWeight: topBarRecipe.actionLabel.fontWeight,
              },
            ]}
            variant={topBarRecipe.actionLabel.textVariant}
          >
            {label}
          </Text>
        ) : null}
      </>
    ),
    disabled,
    onPress: handlePress,
    role: intent,
    style: ({ pressed }) => [
      {
        alignItems: "center",
        direction: theme.environment.direction,
        gap: topBarRecipe.action.gap,
        justifyContent: "center",
        minHeight: topBarRecipe.action.minHeight,
        minWidth: topBarRecipe.action.minWidth,
        opacity: disabled
          ? topBarRecipe.action.disabledOpacity
          : pressed
            ? topBarRecipe.action.pressedOpacity
            : 1,
        paddingHorizontal: topBarRecipe.action.paddingHorizontal,
      },
      layoutStyle,
    ],
  };
  if (props.intent === "link") {
    if (!props.renderLink && !props.onNavigate) {
      throw new TypeError("TopBarAction link intent requires renderLink or onNavigate");
    }
    const linkProps = { ...controlProps, destination: props.destination };
    return props.renderLink?.(linkProps) ?? <Pressable {...controlProps} />;
  }
  return props.renderAction?.(controlProps) ?? <Pressable {...controlProps} />;
}

export type TopBarActionGroupIconRenderProps = Readonly<{
  color: string;
  /** Pixel size resolved from `topBarRecipe.actionGroup.glyph`. */
  size: number;
  strokeWidth: number;
  disabled: boolean;
}>;

export type TopBarActionGroupAction = TopBarActionGroupItemDescriptor & Readonly<{
  onPress: () => void;
  /** Lucide icon for this tool; HJM supplies color, size and stroke. */
  renderIcon: (props: TopBarActionGroupIconRenderProps) => ReactNode;
  testID?: string;
}>;

export type TopBarActionGroupProps = Readonly<{
  /** Two or three icon-only tools in reading order, e.g. more then close. */
  actions: readonly TopBarActionGroupAction[];
  /** Optional localized name for the whole group, e.g. "Mini-app menu". */
  accessibilityLabel?: string;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Grouped trailing tools in one pill with dividers ("more | close"), for `TopBar actions`. Each tool is its own
 * named button; the dividers are decoration hidden from assistive tech.
 */
export function TopBarActionGroup(props: TopBarActionGroupProps) {
  const { actions, accessibilityLabel, layoutStyle } = props;
  assertNoRemovedStyleProps("TopBarActionGroup", props, ["style"]);
  validateTopBarActionGroup(actions);
  if (accessibilityLabel !== undefined && !accessibilityLabel.trim()) {
    throw new TypeError("TopBarActionGroup accessibilityLabel must not be empty");
  }
  const theme = useHjmNativeTheme();
  const recipe = topBarRecipe.actionGroup;
  const content = resolveColorReference(recipe.content, theme.palette);
  const dividerColor = resolveColorReference(recipe.divider.color, theme.palette);
  const pressedBackground = resolveColorReference(recipe.pressedBackground, theme.palette);
  return (
    <View
      role="group"
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          alignItems: "center",
          backgroundColor: resolveColorReference(recipe.background, theme.palette),
          borderColor: resolveColorReference(recipe.border, theme.palette),
          borderRadius: theme.tokens.radius[recipe.radius],
          borderWidth: recipe.borderWidth,
          direction: theme.environment.direction,
          flexDirection: "row",
          height: recipe.height,
          overflow: "hidden",
          paddingHorizontal: recipe.paddingHorizontal,
        },
        layoutStyle,
      ]}
    >
      {actions.map((action, index) => {
        const disabled = action.disabled === true;
        return (
          <Fragment key={action.id}>
            {index > 0 ? (
              <View
                accessibilityElementsHidden
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={{ backgroundColor: dividerColor, height: recipe.divider.height, width: recipe.divider.width }}
              />
            ) : null}
            <Pressable
              accessible
              accessibilityLabel={action.accessibilityLabel}
              accessibilityRole="button"
              accessibilityState={{ disabled }}
              disabled={disabled}
              hitSlop={{ top: recipe.hitSlop, bottom: recipe.hitSlop }}
              onPress={() => { if (!disabled) action.onPress(); }}
              role="button"
              testID={action.testID}
              style={({ pressed }) => ({
                alignItems: "center",
                alignSelf: "stretch",
                backgroundColor: pressed && !disabled ? pressedBackground : "transparent",
                borderRadius: theme.tokens.radius[recipe.radius],
                justifyContent: "center",
                minWidth: recipe.segmentMinWidth,
                opacity: disabled ? recipe.disabledOpacity : 1,
                ...(action.label !== undefined ? { paddingHorizontal: recipe.labeledSegment.paddingHorizontal } : {}),
              })}
            >
              <View
                accessibilityElementsHidden
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={{ alignItems: "center", flexDirection: "row", gap: recipe.labeledSegment.gap }}
              >
                {action.renderIcon({ color: content, size: glyph[recipe.glyph], strokeWidth: recipe.iconStrokeWidth, disabled })}
                {action.label !== undefined ? (
                  <Text variant={recipe.labeledSegment.typography} color={content} numeric="tabular" numberOfLines={1}>
                    {action.label}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}

export type TopBarProps = Readonly<{
  title?: string;
  /** Product control in the shared title slot; exclusive with text title affordances. */
  titleContent?: ReactNode;
  /** @deprecated Header supporting copy is no longer displayed; retained until the next major API cleanup. */
  subtitle?: string;
  /** Optional visual before the title, such as a small product avatar. */
  titleLeading?: ReactNode;
  /** Makes the complete title slot a named 44pt action. */
  onTitlePress?: NonNullable<PressableProps["onPress"]>;
  titleAccessibilityLabel?: string;
  titleAccessibilityHint?: string;
  /** Leaving this screen: icon-only back/close fixed at the leading edge (2026-10-17). Exclusive with `leading`. */
  exit?: ScreenExit;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Semantic alias for trailing actions; do not combine with `trailing`. */
  actions?: ReactNode;
  centered?: boolean;
  safeAreaTop?: number;
  /** Share a product scene behind the bar without replacing its layout or controls. */
  surface?: "default" | "transparent";
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
        }>;

/** Native screen top bar with logical action slots and large-text reflow. */
export function TopBar({
  title,
  titleContent: customTitleContent,
  subtitle,
  titleLeading,
  onTitlePress,
  titleAccessibilityLabel,
  titleAccessibilityHint,
  exit,
  leading: leadingSlot,
  trailing,
  actions,
  centered = topBarRecipe.defaults.centered,
  safeAreaTop = 0,
  surface = "default",
  layoutStyle,
  ...removedProps
}: TopBarProps) {
  assertNoRemovedStyleProps("TopBar", removedProps, ["style", "leadingStyle", "titleStyle", "trailingStyle"]);
  if (exit) validateScreenExit(exit, leadingSlot !== undefined);
  const leading = exit ? <ScreenExitButton {...exit} /> : leadingSlot;
  if (customTitleContent !== undefined && (title !== undefined || subtitle !== undefined || titleLeading !== undefined || onTitlePress !== undefined || titleAccessibilityLabel !== undefined || titleAccessibilityHint !== undefined)) {
    throw new TypeError("TopBar titleContent is exclusive with title affordances");
  }
  if (subtitle !== undefined && !subtitle.trim()) throw new TypeError("TopBar subtitle must not be empty");
  if (!Number.isFinite(safeAreaTop) || safeAreaTop < 0) {
    throw new RangeError("TopBar safeAreaTop must be non-negative");
  }
  if (title !== undefined && !title.trim()) {
    throw new TypeError("TopBar title must be omitted or contain non-whitespace copy");
  }
  if (titleAccessibilityLabel !== undefined && !titleAccessibilityLabel.trim()) {
    throw new TypeError("TopBar titleAccessibilityLabel must not be empty");
  }
  const hasLeading = leading !== undefined && leading !== null && leading !== false;
  const hasTrailing = trailing !== undefined && trailing !== null && trailing !== false;
  const hasActions = actions !== undefined && actions !== null && actions !== false;
  if (hasTrailing && hasActions) {
    throw new TypeError("TopBar accepts either trailing or actions, not both");
  }
  const trailingContent = hasTrailing ? trailing : actions;
  const hasTrailingContent = hasTrailing || hasActions;
  const hasTitle = title !== undefined || customTitleContent !== undefined;
  const resolvedTitle = title ?? "";
  if (!hasTitle && (
    subtitle !== undefined ||
    titleLeading !== undefined ||
    onTitlePress !== undefined ||
    titleAccessibilityLabel !== undefined ||
    titleAccessibilityHint !== undefined
  )) {
    throw new TypeError("TopBar title affordance props require a title");
  }
  if (titleAccessibilityHint !== undefined && onTitlePress === undefined) {
    throw new TypeError("TopBar titleAccessibilityHint requires onTitlePress");
  }
  const renderCompactLeadingSlot = hasLeading || (hasTitle && centered);
  const renderCompactTrailingSlot = hasTrailingContent || (hasTitle && centered);
  const theme = useHjmNativeTheme();
  const largeText = theme.environment.textScale >= topBarRecipe.largeTextThreshold;
  const resolvedTitleStyle: StyleProp<TextStyle> = [
    {
      color: resolveColorReference(topBarRecipe.title.color, theme.palette),
      fontWeight: topBarRecipe.title.fontWeight,
      // A title that wraps stays centered line by line, as on web (2026-12-23 Diairy: a German title leaned to the left).
      textAlign: centered && !largeText ? "center" : "auto",
    },
  ];
  const renderTitle = (
    containerStyle: StyleProp<ViewStyle>,
    numberOfLines?: number,
  ) => {
    // Match Web: a clickable title is a UI button; a static heading keeps display.
    const titleContent = (
      <>
        {titleLeading !== undefined && titleLeading !== null && titleLeading !== false ? (
          <View
            accessibilityElementsHidden
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
          >
            {titleLeading}
          </View>
        ) : null}
        <View style={{ flexShrink: 1, minWidth: 0 }}>
        <Text
          fontRole={onTitlePress ? "ui" : "display"}
          {...(onTitlePress
            ? { accessible: false }
            : {
                accessibilityLabel: titleAccessibilityLabel,
                accessibilityRole: "header" as const,
              })}
          numberOfLines={numberOfLines}
          style={[{ flexShrink: 1, minWidth: 0 }, resolvedTitleStyle]}
          variant={topBarRecipe.title.textVariant}
        >
          {resolvedTitle}
        </Text>
        </View>
      </>
    );
    const commonStyle: StyleProp<ViewStyle> = [
      containerStyle,
      {
        alignItems: "center",
        direction: theme.environment.direction,
        flexDirection: "row",
        gap: topBarRecipe.titleAction.gap,
        justifyContent: centered ? "center" : "flex-start",
        minHeight: topBarRecipe.titleAction.minHeight,
        minWidth: topBarRecipe.titleAction.minWidth,
      },
    ];
    if (customTitleContent !== undefined) return <View accessible={false} style={commonStyle}>{customTitleContent}</View>;
    if (onTitlePress) {
      return (
        <PressableSurface press="control"
          accessible
          accessibilityHint={titleAccessibilityHint}
          accessibilityLabel={titleAccessibilityLabel ?? resolvedTitle}
          accessibilityRole="button"
          onPress={onTitlePress}
          style={({ pressed }) => [
            commonStyle,
            { opacity: pressed ? topBarRecipe.titleAction.pressedOpacity : 1 },
          ]}
        >
          {titleContent}
        </PressableSurface>
      );
    }
    return (
      <View
        accessible={false}
        style={commonStyle}
      >
        {titleContent}
      </View>
    );
  };
  return (
    <View
      accessibilityRole="toolbar"
      style={[
        {
          alignItems: largeText ? "stretch" : "center",
          backgroundColor: surface === "transparent" ? "transparent" : resolveColorReference(topBarRecipe.background, theme.palette),
          direction: theme.environment.direction,
          flexDirection: largeText ? "column" : "row",
          gap: topBarRecipe.gap,
          minHeight: topBarRecipe.minHeight + safeAreaTop,
          paddingHorizontal: topBarRecipe.paddingHorizontal,
          paddingTop: safeAreaTop,
        },
        layoutStyle,
      ]}
    >
      {largeText ? (
        // These branches have different host hierarchies. Reusing the full-width
        // large row as a compact side slot left Fabric's layout stale after an OS
        // text-size reset; replace that subtree instead of overriding it in apps.
        <Fragment key="large-text">
          {hasLeading || hasTitle ? (
            <View
              style={{
                alignItems: "center",
                direction: theme.environment.direction,
                flexDirection: "row",
                gap: topBarRecipe.gap,
                width: "100%",
              }}
            >
              {hasLeading ? (
                <View
                  style={[
                    {
                      alignItems: "flex-start",
                      direction: theme.environment.direction,
                      flexDirection: "row",
                      minWidth: topBarRecipe.sideMinWidth,
                    },
                  ]}
                >
                  {leading}
                </View>
              ) : null}
              {hasTitle ? (
                renderTitle({ flex: 1, flexShrink: 1, minWidth: 0 })
              ) : null}
              {hasTitle && centered && hasLeading ? (
                <View
                  accessibilityElementsHidden
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  style={{ minWidth: topBarRecipe.sideMinWidth }}
                />
              ) : null}
            </View>
          ) : null}
          {hasTrailingContent ? (
            <View
              style={[
                {
                  direction: theme.environment.direction,
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: topBarRecipe.gap,
                  justifyContent: "flex-end",
                  minWidth: topBarRecipe.sideMinWidth,
                  width: "100%",
                },
              ]}
            >
              {trailingContent}
            </View>
          ) : null}
        </Fragment>
      ) : (
        <Fragment key="compact">
          {renderCompactLeadingSlot ? (
            <View
              style={[
                {
                  alignItems: "center",
                  direction: theme.environment.direction,
                  flex: hasTitle ? 1 : undefined,
                  flexDirection: "row",
                  justifyContent: "flex-start",
                  minWidth: topBarRecipe.sideMinWidth,
                },
              ]}
            >
              {hasLeading ? leading : null}
            </View>
          ) : null}
          {hasTitle ? (
            // Keep long route titles readable; the screen-chrome contract promises wrapping, while a one-line cap silently hid the rest.
            renderTitle({ flex: 2, flexShrink: 1, minWidth: 0 })
          ) : null}
          {renderCompactTrailingSlot ? (
            <View
              style={[
                {
                  alignItems: "center",
                  direction: theme.environment.direction,
                  // A centred title needs equal side shares to sit on the bar's centre. A start-aligned title does not,
                  // and `flex: 1` (basis 0) sized this slot from its share alone: Yoga has no CSS `min-width: auto`, so
                  // tools wider than a third of the bar (Utilverse 44pt button + two-tool capsule, 2026-12-08) spilled
                  // over the title. Basis auto gives the tools their content width (as Web's `auto` column does) and the
                  // title takes the rest; shrink 1 still wraps tools that exceed the whole bar.
                  ...(hasTitle ? (centered ? { flex: 1 } : { flexShrink: 1 }) : {}),
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: topBarRecipe.gap,
                  justifyContent: "flex-end",
                  marginStart: hasTitle ? undefined : "auto",
                  minWidth: topBarRecipe.sideMinWidth,
                },
              ]}
            >
              {hasTrailingContent ? trailingContent : null}
            </View>
          ) : null}
        </Fragment>
      )}
    </View>
  );
}

/** Flat and sectioned menus share collection identifiers and rendering slots. */
export type MenuItem<Value extends string = string> = Omit<
  CollectionItemDescriptor<Value>, "textValue"
> & Readonly<{ textValue?: string }>;

export type MenuSection<
  Value extends string = string,
  SectionKey extends string = string,
> = Readonly<{ id: SectionKey; items: readonly MenuItem<Value>[] }> & (
  | Readonly<{ label: string; accessibilityLabel?: string }>
  | Readonly<{ label?: string; accessibilityLabel: string }>
);

/** `items` and `sections` take the same item: its label is its text value unless it says otherwise. */
const menuCollectionItem = <Value extends string>(item: MenuItem<Value>): CollectionItemDescriptor<Value> => ({
  id: item.id,
  label: item.label,
  textValue: item.textValue ?? item.label,
  ...(item.description === undefined ? {} : { description: item.description }),
  ...(item.shortcut === undefined ? {} : { shortcut: item.shortcut }),
  ...(item.tone === undefined ? {} : { tone: item.tone === "danger" ? "danger" : "neutral" }),
  ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
});

export type MenuOpenChangeReason =
  | "trigger"
  | "selection"
  | "escape"
  | "outside"
  | "programmatic";

export type MenuItemRenderProps = Readonly<{
  selected: boolean;
  disabled: boolean;
  color: string;
  size: number;
}>;

export type MenuTriggerRenderProps = Readonly<{
  accessibilityState: Readonly<{ busy: boolean; disabled: boolean; expanded: boolean }>;
  onPress: () => void;
}>;

/** What a choice still has to do, run once the menu's window has gone. */
function useMenuAfterDismiss(visible: boolean) {
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const pending = useRef<null | (() => void | Promise<void>)>(null);
  // Reopening invalidates the previous selection, and so does unmounting.
  useLayoutEffect(() => { if (visible) pending.current = null; }, [visible]);
  useEffect(() => () => { pending.current = null; }, []);
  const [api] = useState(() => ({
    queue(callback: null | (() => void | Promise<void>)) { pending.current = callback; },
    onDismiss() {
      if (visibleRef.current) return;
      const run = pending.current;
      pending.current = null;
      if (run) void run();
    },
  }));
  return api;
}

export type MenuProps<
  Value extends string = string,
  SectionKey extends string = string,
> = Omit<
  ModalProps,
  | "animationType"
  | "children"
  | "onDismiss"
  | "onRequestClose"
  | "onShow"
  | "style"
  | "transparent"
  | "visible"
> &
  Readonly<{
    triggerLabel: string;
    title?: string;
    description?: string;
    /** Header close keeps long modal action collections compact; footer preserves existing menus. */
    dismissPlacement?: "header" | "footer" | "none";
    /** Native defaults to grouped; anchored follows the trigger, bottom presents an action list. */
    presentation?: MenuPresentation;
    items?: readonly MenuItem<Value>[];
    sections?: readonly MenuSection<Value, SectionKey>[];
    source?: CollectionSource<Value, SectionKey>;
    selection?: CollectionSelectionModel<Value>;
    onAction?: (value: Value) => void | Promise<void>;
    onActionAfterDismiss?: (value: Value) => void | Promise<void>;
    onSelectionAfterDismiss?: (value: Value) => void | Promise<void>;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, reason: MenuOpenChangeReason) => void;
    onDismiss?: (reason: MenuOpenChangeReason) => void;
    disabled?: boolean;
    readOnly?: boolean;
    busy?: boolean;
    readOnlyLabel?: string;
    asyncState?: AsyncCollectionState;
    onRetry?: () => void;
    retryLabel?: string;
    density?: MenuDensity;
    renderLeading?: (
      item: CollectionItemDescriptor<Value>,
      props: MenuItemRenderProps,
    ) => ReactNode;
    renderTrailing?: (item: CollectionItemDescriptor<Value>) => ReactNode;
    /** Localized accessible name and visible label for dismissing the menu. */
    dismissLabel: string;
    /** What the menu button looks like; the menu owns the press, even over a pressable such as IconButton. */
    trigger?: ReactNode;
    renderTrigger?: (props: MenuTriggerRenderProps) => ReactElement;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
      }>;

/** Sectioned Native action/selection menu with teardown-safe action callbacks. */
export function Menu<
  Value extends string = string,
  SectionKey extends string = string,
>({
  triggerLabel,
  title = "",
  description,
  dismissPlacement = "footer",
  presentation = "grouped",
  items,
  sections,
  source: sourceProp,
  selection = { mode: "none" },
  onAction,
  onActionAfterDismiss,
  onSelectionAfterDismiss,
  open,
  defaultOpen = false,
  onOpenChange,
  onDismiss,
  disabled = false,
  readOnly = false,
  busy = false,
  readOnlyLabel,
  asyncState = { status: "idle" },
  onRetry,
  retryLabel,
  density: suppliedDensity,
  renderLeading,
  renderTrailing,
  dismissLabel,
  trigger,
  renderTrigger,
  layoutStyle,
  ...modalProps
}: MenuProps<Value, SectionKey>) {
  assertNoRemovedStyleProps("Menu", modalProps, ["style"]);
  const providedSources = [sourceProp, items, sections].filter(
    (candidate) => candidate !== undefined,
  ).length;
  if (providedSources !== 1) {
    throw new TypeError("Menu requires exactly one of source, items, or sections");
  }
  const source: CollectionSource<Value, SectionKey> = sourceProp ?? (sections
    ? { sections: sections.map((section) => ({ ...section, items: section.items.map(menuCollectionItem) })) }
    : { items: (items ?? []).map(menuCollectionItem) });
  validateCollection(source);
  const collectionItems = flattenCollectionItems(source) as readonly CollectionItemDescriptor<Value>[];
  if (collectionItems.length === 0 && asyncState.status === "idle") {
    throw new Error("Menu requires an item or a non-idle asyncState");
  }
  const theme = useHjmNativeTheme();
  const density = suppliedDensity ?? resolveDensityDefault(theme.environment.density, { comfortable: menuRecipe.defaults.density, compact: "compact" } as const);
  const { colors, environment } = theme;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  // `opened` is the owner's word; `visible` is also false while another screen is in front (overlay-scope.tsx).
  const opened = open ?? uncontrolledOpen;
  const openedRef = useRef(opened);
  openedRef.current = opened;
  const { shown: visible, departedRef, capture } = useOverlayGate({ open: opened, notifyLeave: () => close("programmatic") });
  const [uncontrolledSingle, setUncontrolledSingle] = useState<Value | null>(
    selection.mode === "single" ? selection.defaultSelectedKey ?? null : null,
  );
  const [uncontrolledMultiple, setUncontrolledMultiple] = useState<ReadonlySet<Value>>(
    selection.mode === "multiple"
      ? selection.defaultSelectedKeys ?? new Set<Value>()
      : new Set<Value>(),
  );
  const selectedSingle = selection.mode === "single"
    ? selection.selectedKey ?? uncontrolledSingle
    : null;
  const selectedMultiple = selection.mode === "multiple"
    ? selection.selectedKeys ?? uncontrolledMultiple
    : new Set<Value>();
  for (const key of selection.mode === "multiple"
    ? selectedMultiple
    : selectedSingle === null ? [] : [selectedSingle]) {
    if (!collectionItems.some((item) => item.id === key)) {
      throw new RangeError(`Menu selection must identify an item: ${key}`);
    }
  }
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const itemRefs = useRef(new Map<Value, ComponentRef<typeof View>>());
  const [anchor, setAnchor] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  // The menu stays presented for its short exit; the dismissal (and the action waiting for it) follows that exit.
  const { presented, popup } = usePresentedPopup(overlayMotion.menu, visible, theme.environment.reducedMotion, presentation !== "anchored" || anchor !== null);
  const modalDismiss = useMenuAfterDismiss(presented);
  // Reopened while closing: the selection that was closing it must not run under the open menu.
  useLayoutEffect(() => { if (visible) modalDismiss.queue(null); }, [modalDismiss, visible]);
  const densityContract = menuRecipe.density[density];
  const presentationRecipe = menuRecipe.presentations[presentation];
  // A region's insets inside an OverlayRegion, the window's otherwise: the menu root is the overlay layer.
  const insets = useOverlaySafeAreaInsets();
  const window = useWindowDimensions();
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const [rootBounds, setRootBounds] = useState({ x: 0, y: 0, width: window.width, height: window.height });
  const [menuHeight, setMenuHeight] = useState(0);
  const measureAnchor = useCallback(() => {
    if (!presented || presentation !== "anchored") return;
    rootRef.current?.measureInWindow((rootX, rootY, width, height) => {
      triggerRef.current?.measureInWindow((x, y, triggerWidth, triggerHeight) => {
        setRootBounds({ x: rootX, y: rootY, width, height });
        setAnchor({ x: x - rootX, y: y - rootY, width: triggerWidth, height: triggerHeight });
      });
    });
  }, [presented, presentation]);
  useEffect(() => {
    if (!presented) { setAnchor(null); setMenuHeight(0); return; }
    measureAnchor();
  }, [measureAnchor, presented, window.width, window.height]);
  const anchorPosition = anchor ? resolveNativeMenuPosition(anchor, {
    width: rootBounds.width, height: rootBounds.height,
    top: Math.max(0, (insets.top ?? 0) - rootBounds.y), bottom: (insets.bottom ?? 0),
    left: (insets.left ?? 0), right: (insets.right ?? 0),
  }, menuHeight, environment.direction, presentationRecipe.maxWidth) : null;
  const menuShadow = theme.designProfile?.tokens.shadow.floating ?? shadow.floating;
  const edgeWidth = resolveOverlayEdgeWidth(menuRecipe.surface, environment.theme, menuShadow.opacity > 0);
  const edge = edgeWidth ? { borderWidth: edgeWidth, borderColor: resolveColorReference(menuRecipe.surface.border, theme.palette) } : undefined;
  // A heading, or the header close, insets the panel it stands on. An anchored menu stands by its control, so its title
  // is only its accessible name (as Web).
  const headerClose = presentation !== "anchored" && dismissPlacement === "header";
  const hasHeading = presentation !== "anchored" && Boolean(title.trim() || description);
  const panelPadding = headerClose || hasHeading ? spacing.sm : presentationRecipe.padding;
  // Beside a footer button that is a card of its own, the list's card is the floating plate and takes the edge. The
  // heading stands on it too: on the transparent panel it was drawn on the scrim (2026-12-24).
  const listIsPlate = presentation === "bottom" && dismissPlacement === "footer";
  const onPlate = (list: ReactElement) => listIsPlate
    ? <View style={{ flexShrink: 1, gap: presentationRecipe.gap, padding: panelPadding, borderRadius: theme.tokens.radius.md, backgroundColor: colors.bg, ...edge }}>{list}</View>
    : list;
  const requestOpen = useCallback((next: boolean, reason: MenuOpenChangeReason) => {
    if (next === opened) return;
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next, reason);
  }, [onOpenChange, open, opened]);
  /** Hidden, but its owner kept it open: the `onDismiss` it is still owed. */
  const owedDismiss = useRef<MenuOpenChangeReason | null>(null);
  useEffect(() => {
    const reason = owedDismiss.current;
    if (reason === null || (opened && !visible)) return;
    owedDismiss.current = null;
    if (!opened) onDismiss?.(reason);
  }, [onDismiss, opened, visible]);
  const close = useCallback((reason: MenuOpenChangeReason, after?: null | (() => void | Promise<void>)) => {
    // Already closing: Android back still reaches the window, and the first close owns the reason and what follows it.
    if (!openedRef.current) return;
    const stillHere = capture();
    modalDismiss.queue(async () => {
      // The screen changed after the choice: a "block this person?" dialog must not open over someone else's letter,
      // and the trigger that would take focus is covered.
      if (!stillHere()) {
        if (openedRef.current) owedDismiss.current = reason;
        else onDismiss?.(reason);
        return;
      }
      const handle = findNodeHandle(triggerRef.current);
      if (typeof handle === "number") AccessibilityInfo.setAccessibilityFocus(handle);
      onDismiss?.(reason);
      await after?.();
    });
    requestOpen(false, reason);
  }, [capture, modalDismiss, onDismiss, requestOpen]);
  useEffect(() => {
    if (visible && (disabled || readOnly)) close("programmatic");
  }, [close, disabled, readOnly, visible]);
  const focusFirstItem = () => {
    const first = collectionItems.find((item) => !item.disabled) ?? collectionItems[0];
    if (!first) return;
    const target = itemRefs.current.get(first.id);
    if (target) {
      const handle = findNodeHandle(target);
      if (typeof handle === "number") AccessibilityInfo.setAccessibilityFocus(handle);
    }
  };
  const activate = (item: CollectionItemDescriptor<Value>) => {
    // A finger already down when the screen changed still lifts on this row, and pointerEvents does not stop it.
    // Nor does it while its owner closes the menu: `close` would drop what follows a choice reported here.
    if (departedRef.current || !openedRef.current || item.disabled || disabled || readOnly || busy) return;
    if (selection.mode === "single") {
      if (selection.selectedKey === undefined) setUncontrolledSingle(item.id);
      selection.onSelectionChange?.(item.id);
      close("selection", onSelectionAfterDismiss
        ? () => onSelectionAfterDismiss(item.id)
        : null);
      return;
    }
    if (selection.mode === "multiple") {
      const next = new Set(selectedMultiple);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      if (selection.selectedKeys === undefined) setUncontrolledMultiple(next);
      selection.onSelectionChange?.(next);
      return;
    }
    void onAction?.(item.id);
    close("selection", onActionAfterDismiss ? () => onActionAfterDismiss(item.id) : null);
  };
  const isSelected = (item: CollectionItemDescriptor<Value>) => selection.mode === "single"
    ? selectedSingle === item.id
    : selection.mode === "multiple" && selectedMultiple.has(item.id);
  const isItemDisabled = (item: CollectionItemDescriptor<Value>) => item.disabled === true || disabled || readOnly || busy;
  // Resolved for every item first: one glyph of an item's own gives all items the slot, so the labels start at one line.
  const ownMarks = collectionItems.map((item) => {
    const color = resolveColorReference(item.tone === "danger" ? menuRecipe.dangerIndicator.color : menuRecipe.leading.color, theme.palette);
    const size = glyph[menuRecipe.leading.glyph];
    return { item, color, size, mark: renderLeading?.(item, { selected: isSelected(item), disabled: isItemDisabled(item), color, size }) || null };
  });
  const hasLeading = ownMarks.some(({ mark }) => mark !== null);
  const leadingMarks = new Map(ownMarks.map(({ item, color, size, mark: own }) => {
    // The triangle only fills the column of a danger item without a glyph; it never opens the column (menuRecipe.dangerIndicator).
    const mark = own ?? (hasLeading && item.tone === "danger" ? <LucideGlyph icon={TriangleAlert} size={glyph[menuRecipe.dangerIndicator.glyph]} color={color} /> : null);
    return [item.id, mark === null ? null : (
      <GlyphAppearanceProvider color={color} size={size}><IconInkProvider color={color}>{mark}</IconInkProvider></GlyphAppearanceProvider>
    )] as const;
  }));
  const renderItem = (item: CollectionItemDescriptor<Value>, index: number) => {
    const selected = isSelected(item);
    const itemDisabled = isItemDisabled(item);
    const contentColor = resolveColorReference(
      item.tone === "danger" ? menuRecipe.tones.danger : menuRecipe.tones.neutral,
      theme.palette,
    );
    const trailing = renderTrailing?.(item);
    return (
      <Pressable
        key={item.id}
        ref={(node) => {
          if (node) itemRefs.current.set(item.id, node);
          else itemRefs.current.delete(item.id);
        }}
        accessibilityHint={item.description}
        accessibilityLabel={item.label}
        accessibilityRole="menuitem"
        accessibilityState={{
          disabled: itemDisabled,
          ...(selection.mode === "single" ? { selected } : {}),
          ...(selection.mode === "multiple" ? { checked: selected } : {}),
        }}
        disabled={itemDisabled}
        onPress={() => activate(item)}
        // Shared selection treatments (selectionTreatmentContract): a chosen item is the trailing check only, with no
        // fill (2026-12-08, as Web); a press shows the `active` canvas fill.
        style={({ pressed }) => [
          minimumTargetStyle,
          {
            alignItems: "center",
            ...resolveActiveRowStyle(theme.palette, pressed),
            // A rounded row bends the separator on its top edge; the scroller clips the outer corners (as Web).
            borderRadius: index > 0 ? 0 : theme.tokens.radius[densityContract.radius],
            direction: environment.direction,
            flexDirection: "row",
            gap: densityContract.gap,
            minHeight: density === "compact" ? densityContract.minHeight : presentationRecipe.rowHeight,
            borderTopWidth: index > 0 ? 1 : 0,
            borderTopColor: resolveColorReference(menuRecipe.separator, theme.palette),
            opacity: itemDisabled ? menuRecipe.states.disabledOpacity : 1,
            paddingHorizontal: densityContract.paddingHorizontal,
            // Only a row taller than its floor reaches it: two-line labels ran against the separators (Web pads the same).
            paddingVertical: spacing.xs,
          },
        ]}
      >
        {hasLeading ? (
          <View accessibilityElementsHidden accessible={false} importantForAccessibility="no-hide-descendants"
            style={{ alignItems: "center", minWidth: glyph[menuRecipe.leading.glyph] }}>
            {leadingMarks.get(item.id)}
          </View>
        ) : null}
        <View style={{ flex: 1, gap: spacing.xxs, minWidth: 0 }}>
          <Text
              fontRole="ui" style={{ color: contentColor }} variant={densityContract.label.textVariant}>{item.label}</Text>
          {item.description ? <Text tone="muted" variant={densityContract.description.textVariant}>{item.description}</Text> : null}
        </View>
        {item.shortcut ? <Text accessible={false} tone="muted" variant={menuRecipe.shortcut.textVariant}>{item.shortcut}</Text> : null}
        {trailing ? <View accessibilityElementsHidden accessible={false}>{trailing}</View> : null}
        {/* Every item of a selectable menu keeps the check's box so choosing never shifts a label; after a shortcut or
            trailing value it sits the tighter mark gap away, as in ListRow. */}
        {selection.mode === "none" ? null : (
          <ChosenMark selected={selected} followsTrailing={Boolean(item.shortcut || trailing)} rowGap={densityContract.gap} />
        )}
      </Pressable>
    );
  };
  // A section without items is nothing to choose from: neither its label nor a line is drawn (Web rejects one).
  const collection = source.sections ? source.sections.filter((section) => section.items.length > 0).map((section, sectionIndex) => (
    <View key={section.id} accessibilityLabel={section.accessibilityLabel ?? section.label}>
      {/* The only edge a section without a visible label has, so it is as wide as the lines between items. */}
      {sectionIndex > 0 ? (
        <View testID="hjm-menu-separator" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ height: 1, marginVertical: spacing.xxs, backgroundColor: resolveColorReference(menuRecipe.separator, theme.palette) }} />
      ) : null}
      {section.label ? (
        <Text
          style={{
            color: resolveColorReference(menuRecipe.sectionLabel.color, theme.palette),
            paddingHorizontal: menuRecipe.sectionLabel.paddingHorizontal,
            paddingVertical: menuRecipe.sectionLabel.paddingVertical,
          }}
          variant={menuRecipe.sectionLabel.textVariant}
        >
          {section.label}
        </Text>
      ) : null}
      {section.items.map(renderItem)}
    </View>
  )) : collectionItems.map(renderItem);
  const triggerProps: MenuTriggerRenderProps = {
    accessibilityState: { busy, disabled: disabled || readOnly || busy, expanded: visible },
    onPress: () => {
      if (!disabled && !readOnly && !busy) requestOpen(!opened, "trigger");
    },
  };

  return (
    <View style={[layoutStyle]}>
      {/* A host told to stretch (the disclosure half of SplitAction) hands its height on to the trigger. */}
      <View ref={triggerRef} collapsable={false} onLayout={measureAnchor} style={StyleSheet.flatten(layoutStyle as StyleProp<Pick<ViewStyle, "alignSelf">>)?.alignSelf === "stretch" ? { flexGrow: 1 } : null}>
        {renderTrigger ? renderTrigger(triggerProps) : (
          <Pressable
            accessibilityHint={readOnly ? readOnlyLabel : undefined}
            accessibilityLabel={triggerLabel}
            accessibilityRole="button"
            accessibilityState={triggerProps.accessibilityState}
            disabled={disabled || readOnly || busy}
            onPress={triggerProps.onPress}
            style={({ pressed }) => [
              minimumTargetStyle,
              {
                alignItems: "center",
                justifyContent: "center",
                opacity: disabled || busy ? menuRecipe.states.disabledOpacity : pressed ? 0.86 : 1,
              },
            ]}
          >
            {/* An IconButton here (the documented row menu) is a Pressable of its own and took the touch, so the menu
                never opened (2026-12-22 Utilverse QA round 38). The trigger draws; this Pressable is the button. */}
            {trigger === undefined ? <Text tone="brand" variant="label">{triggerLabel}</Text> : <View pointerEvents="none">{trigger}</View>}
          </Pressable>
        )}
      </View>
      <OverlayPresenter
        {...modalProps}
        animationType="none"
        onDismiss={modalDismiss.onDismiss}
        onRequestClose={() => close("escape")}
        onShow={() => {
          // Chosen from or closed before the window was reported up.
          if (!visible) return;
          measureAnchor();
          focusFirstItem();
        }}
        transparent
        visible={presented}
      >
        <View ref={rootRef} collapsable={false} onLayout={measureAnchor} pointerEvents={visible ? "auto" : "none"}
          // The anchored panel stands at a measured `left`, which a right-to-left device mirrors in any other direction
          // (PhysicalLayer); the panel itself reads in the product's direction.
          style={{ direction: "ltr", flex: 1, justifyContent: presentation === "bottom" ? "flex-end" : "center",
            paddingTop: (insets.top ?? 0) + spacing.md, paddingBottom: (insets.bottom ?? 0) + spacing.md,
            paddingLeft: (insets.left ?? 0) + spacing.md, paddingRight: (insets.right ?? 0) + spacing.md }}>
          <Animated.View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: popup.progress }}>
            <Pressable
              accessibilityLabel={dismissLabel}
              accessibilityRole="button"
              onPress={() => close("outside")}
              style={{
                backgroundColor: backdrop.modal.color,
                opacity: resolveScrimOpacity(environment.theme) / (presentation === "anchored" ? 2 : 1),
                bottom: 0,
                left: 0,
                position: "absolute",
                right: 0,
                top: 0,
              }}
            />
          </Animated.View>
          <Animated.View
            accessibilityLabel={title.trim() || triggerLabel}
            accessibilityRole="menu"
            accessibilityViewIsModal
            onAccessibilityEscape={() => close("escape")}
            style={{
              direction: environment.direction,
              alignSelf: "center",
              // A grouped menu is one surface. The list was a surface-coloured card on a canvas-coloured panel, which in a
              // product with a tinted canvas read as two mismatched whites (2027-01-01 Diairy).
              backgroundColor: listIsPlate ? "transparent" : presentation === "grouped" ? colors.surface : colors.bg,
              borderRadius: theme.tokens.radius[menuRecipe.surface.radius],
              ...(listIsPlate ? undefined : edge),
              gap: presentationRecipe.gap,
              opacity: presentation === "anchored" && !anchorPosition ? 0 : popup.progress,
              transform: [{ scale: popup.scale }],
              // Out of the control that opened it; the other presentations have no such point and grow from the middle.
              ...(anchor && anchorPosition ? { transformOrigin: [anchor.x + anchor.width / 2 - anchorPosition.left, anchorPosition.placement === "bottom" ? "0%" : "100%", 0] } : {}),
              maxHeight: "75%",
              maxWidth: presentationRecipe.maxWidth,
              padding: listIsPlate ? 0 : panelPadding,
              width: "100%",
              ...(presentation === "bottom" ? {} : resolveNativeShadowElevation(menuShadow, theme.designProfile !== undefined, 8)),
              ...(presentation === "anchored" ? {
                position: "absolute",
                ...(anchorPosition ? { left: anchorPosition.left, top: anchorPosition.top, width: anchorPosition.width,
                  maxHeight: anchorPosition.maxHeight } : {}),
              } : {}),
            }}
          >
            {onPlate(<>
            {/* Empty titles intentionally hide the heading; rendering an empty Text still reserves a line box. */}
            {hasHeading || headerClose ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 0 }}>
                {/* The heading starts where a row's content does: its icon, or its label without one (as Web). */}
                <View style={{ flex: 1, minWidth: 0, gap: spacing.xxs, paddingStart: densityContract.paddingHorizontal }}>
                  {title.trim() ? <Text variant="body" emphasis="strong" accessibilityRole="header">{title}</Text> : null}
                  {description ? <Text tone="muted" variant="label" numberOfLines={1}>{description}</Text> : null}
                </View>
                {headerClose ? <IconButton label={dismissLabel} onPress={() => close("programmatic")}><LucideGlyph icon={X} size={glyph.sm} color={theme.colors.text} /></IconButton> : null}
              </View>
            ) : null}
            {/* A short action list must size to its content; ScrollView's default growth left empty modal space. */}
            <ScrollView onContentSizeChange={(_width, height) => setMenuHeight(height + presentationRecipe.padding * 2)}
              style={{ flexGrow: 0, flexShrink: 1, borderRadius: theme.tokens.radius.md,
              backgroundColor: presentation === "grouped" ? colors.surface : presentation === "bottom" ? colors.bg : "transparent" }}>
              {asyncState.status === "loading" || asyncState.status === "error" || asyncState.status === "empty" ? (
                <View style={{ gap: spacing.sm, justifyContent: "center", minHeight: densityContract.minHeight, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs }}>
                  {asyncState.status === "loading" ? <Spinner label={asyncState.message} /> : (
                    <Text
                      accessibilityLiveRegion={asyncState.status === "error" ? "assertive" : "polite"}
                      accessibilityRole={asyncState.status === "error" ? "alert" : undefined}
                      tone={asyncState.status === "error" ? "danger" : "muted"}
                    >
                      {asyncState.message}
                    </Text>
                  )}
                  {asyncState.status === "error" && onRetry ? (
                    <Button onPress={onRetry} tone="secondary">{retryLabel ?? dismissLabel}</Button>
                  ) : null}
                </View>
              ) : collection}
              {asyncState.status === "loadingMore" ? <Spinner label={asyncState.message} /> : null}
            </ScrollView>
            </>)}
            {presentation !== "anchored" && dismissPlacement === "footer" ? <Button onPress={() => close("programmatic")} tone="secondary">{dismissLabel}</Button> : null}
          </Animated.View>
        </View>
      </OverlayPresenter>
    </View>
  );
}

export type LoadMoreProps = Readonly<{
  descriptor: LoadMoreDescriptor;
  /** Temporarily block pagination during a product mutation/refetch without claiming a page is loading. */
  disabled?: boolean;
  onLoadMore: LoadMoreRequestHandler;
  mode?: LoadMoreMode;
  density?: LoadMoreDensity;
  onRequestOutcome?: (
    outcome: LoadMoreRequestOutcome,
    reason: LoadMoreRequestReason,
  ) => void;
  onRequestError?: (error: unknown, reason: LoadMoreRequestReason) => void;
  /** Canonical layout-only placement. Controlled visual and state keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export type LoadMoreHandle = Readonly<{
  /** Pass this method to FlatList.onEndReached through a small callback. */
  onEndReached(): Promise<LoadMoreRequestOutcome>;
}>;

function createNativeLoadMoreControllerFacade() {
  type Controller = ReturnType<typeof createLoadMoreController>;
  let active: Controller | null = null;
  return {
    request(
      state: LoadMoreDescriptor["state"],
      reason: "viewport" | "manual" | "retry",
    ) {
      if (!active) throw new Error("Cannot use a detached LoadMore controller");
      return active.request(state, reason);
    },
    attach(controller: Controller) {
      active = controller;
      return () => {
        if (active === controller) active = null;
      };
    },
  } as const;
}

/** Collection footer that de-duplicates automatic and manual page requests. */
export const LoadMore = forwardRef<LoadMoreHandle, LoadMoreProps>(function LoadMore(
  {
    descriptor,
    disabled = false,
    onLoadMore,
    mode = loadMoreRecipe.defaults.mode,
    density = loadMoreRecipe.defaults.density,
    onRequestOutcome,
    onRequestError,
    layoutStyle,

  },
  ref,
) {
  validateLoadMoreDescriptor(descriptor);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const stateRef = useRef(descriptor.state);
  const handlerRef = useRef(onLoadMore);
  stateRef.current = descriptor.state;
  handlerRef.current = onLoadMore;
  const [controllerFacade] = useState(createNativeLoadMoreControllerFacade);
  const requestGeneration = useRef(0);
  const requestActive = useRef(false);
  const lastViewportRequest = useRef<Readonly<{
    mode: LoadMoreMode;
    requestKey: string;
  }> | null>(null);

  useLayoutEffect(() => {
    const controller = createLoadMoreController({
      mode,
      onLoadMore: (request) => handlerRef.current(request),
    });
    const detach = controllerFacade.attach(controller);
    requestGeneration.current += 1;
    requestActive.current = true;
    lastViewportRequest.current = null;
    return () => {
      requestGeneration.current += 1;
      requestActive.current = false;
      detach();
      controller.dispose();
    };
  }, [controllerFacade, mode]);

  const request = useCallback(
    async (reason: LoadMoreRequestReason) => {
      // FlatList may have queued onEndReached before the footer was removed.
      if (!requestActive.current || disabledRef.current) return "blocked-by-state";
      const generation = requestGeneration.current;
      const state = stateRef.current;
      if (reason === "viewport" && mode === "automatic" && state.status === "ready") {
        const previous = lastViewportRequest.current;
        if (
          previous?.mode === mode &&
          previous.requestKey === state.requestKey
        ) {
          const outcome = "already-requesting" as const;
          onRequestOutcome?.(outcome, reason);
          return outcome;
        }
      }
      try {
        const outcome = await controllerFacade.request(state, reason);
        if (generation !== requestGeneration.current) return outcome;
        // Only a successfully completed viewport request retires its cursor.
        // A blocked next page or a rejection must remain eligible for retry.
        if (outcome === "started" && reason === "viewport" && state.status === "ready") {
          lastViewportRequest.current = { mode, requestKey: state.requestKey };
        }
        onRequestOutcome?.(outcome, reason);
        return outcome;
      } catch (error) {
        if (generation === requestGeneration.current) onRequestError?.(error, reason);
        // The request was accepted and started; product error state arrives
        // through the controlled descriptor and optional callback. Keep the
        // FlatList imperative bridge rejection-free like the Web observer.
        return "started";
      }
    },
    [controllerFacade, mode, onRequestError, onRequestOutcome],
  );

  useImperativeHandle(ref, () => ({
    onEndReached: () => request("viewport"),
  }), [request]);

  const { state, labels } = descriptor;
  const densityContract = loadMoreRecipe.density[density];
  const theme = useHjmNativeTheme();
  return (
    <View
      style={[
        {
          alignItems: "center",
          gap: densityContract.gap,
          paddingVertical: densityContract.paddingVertical,
        },
        layoutStyle,
      ]}
    >
      {state.status === "ready" ? (
        <RecipeButton
          disabled={disabled}
          onPress={() => {
            void request("manual").catch(() => undefined);
          }}
          labelStyle={{
            color: resolveColorReference(loadMoreRecipe.trigger.color, theme.palette),
            fontWeight: loadMoreRecipe.trigger.fontWeight,
          }}
          size="small"
          style={{
            borderRadius: theme.tokens.radius[loadMoreRecipe.trigger.radius],
            minHeight: loadMoreRecipe.trigger.minHeight,
            paddingHorizontal: loadMoreRecipe.trigger.paddingHorizontal,
          }}
          tone="link"
        >
          {labels.loadMore}
        </RecipeButton>
      ) : state.status === "loading" ? (
        <View
          accessibilityLabel={labels.loading}
          accessibilityRole="progressbar"
          accessibilityState={{ busy: true }}
          accessible
          style={{
            alignItems: "center",
            flexDirection: "row",
            gap: densityContract.gap,
            justifyContent: "center",
            // The button it replaces is this tall; a shorter spinner row pulled the end of the list up.
            minHeight: loadMoreRecipe.trigger.minHeight,
          }}
        >
          <ActivityIndicator
            color={resolveColorReference(
              spinnerRecipe.tones[loadMoreRecipe.spinner.tone],
              theme.palette,
            )}
            size={loadMoreRecipe.spinner.size}
          />
        </View>
      ) : state.status === "error" ? (
        <>
          <Text
            accessibilityLiveRegion="assertive"
            style={{ color: resolveColorReference(loadMoreRecipe.error.color, theme.palette) }}
            variant={loadMoreRecipe.error.textVariant}
          >
            {state.message}
          </Text>
          <RecipeButton
            disabled={disabled}
            onPress={() => {
              void request("retry").catch(() => undefined);
            }}
            labelStyle={{
              color: resolveColorReference(loadMoreRecipe.trigger.color, theme.palette),
              fontWeight: loadMoreRecipe.trigger.fontWeight,
            }}
            size="small"
            style={{
              borderRadius: theme.tokens.radius[loadMoreRecipe.trigger.radius],
              minHeight: loadMoreRecipe.trigger.minHeight,
              paddingHorizontal: loadMoreRecipe.trigger.paddingHorizontal,
            }}
            tone="link"
          >
            {labels.retry}
          </RecipeButton>
        </>
      ) : (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: resolveColorReference(loadMoreRecipe.end.color, theme.palette) }}
          variant={loadMoreRecipe.end.textVariant}
        >
          {labels.complete}
        </Text>
      )}
    </View>
  );
});
