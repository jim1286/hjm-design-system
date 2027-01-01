import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewProps } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, clamp, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { control } from "@hjmds/design-contracts/foundations";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { sheetPanelBehavior } from "@hjmds/design-contracts/components/sheet";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useHjmNativeTheme } from "./provider.js";
import { useInnerScrollYield } from "./internal/inner-scroll-yield.js";
import { resolveOverlayEdgeWidth } from "./internal/overlay-motion.js";
import { resolveNativeShadowElevation } from "./internal/styles.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type SheetPanelProps = Readonly<{
  children: ReactNode;
  /** Localized name for the always-visible fold/unfold control. */
  handleLabel: string;
  /** Map/canvas layout owns the available height, not the panel's content. */
  maximumHeight?: number;
  height?: number;
  /**
   * `false` opens folded to the handle and `peek`, for a scene whose details wait until asked for (unreleased,
   * 2027-01-01 Unairplane window view). The reader's own folding owns the state from then on.
   */
  defaultExpanded?: boolean;
  onHeightChange?: (height: number) => void;
  layoutStyle?: HjmCompositionStyleProp;
  /**
   * Space at the bottom that something else covers, such as a raised bottom-navigation item overlapping the sheet. The
   * surface still reaches the bottom edge (no map strip under it); the body and the folded handle stay above the
   * covered space (2026-10-25 Diairy map sheet joined to its tab bar).
   */
  safeAreaBottom?: number;
  /** Product artwork above the scrolling body; it must not replace the handle. */
  overlay?: ReactNode;
  /**
   * Summary under the handle that stays visible when the panel folds (unreleased, 2026-12-09 Diairy map sheet: folding
   * to a bare handle hid which letter was selected, so readers kept the panel open over half the map). Folding keeps
   * handle + peek; dragging the peek moves the panel like the handle does. Keep it to one or two short lines; the
   * scrolling body holds the rest. Omit it for the handle-only fold.
   */
  peek?: ReactNode;
  /**
   * Product material in place of the opaque surface, its edge and shadow, such as a system glass view over a scene
   * (unreleased, 2027-01-01 Unairplane). It is clipped to the panel's top corners. The product owns legibility over it;
   * wrap the panel in a dark `HjmNativeProvider` when the material is dark.
   */
  renderSurface?: () => ReactNode;
  /** Domain navigation, such as horizontal letter paging; vertical ownership remains here. */
  contentGesture?: Parameters<typeof Gesture.Exclusive>[number];
  handleActions?: ViewProps["accessibilityActions"];
  onHandleAction?: ViewProps["onAccessibilityAction"];
  testID?: string;
}>;

/** A nonmodal, bottom-anchored sheet. The map behind it keeps pointer and accessibility access. */
export function SheetPanel({ children, handleLabel, maximumHeight, height, defaultExpanded = true, onHeightChange,
  layoutStyle, safeAreaBottom = 0, overlay, peek, renderSurface, contentGesture, handleActions, onHandleAction, testID }: SheetPanelProps) {
  const theme = useHjmNativeTheme();
  const { tokens, palette, designProfile, environment } = theme;
  const reduced = environment.reducedMotion;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const innerScrollYield = useInnerScrollYield();
  const translateY = useSharedValue(0);
  const collapsedBy = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const bodyDragging = useSharedValue(false);
  // Fold distance depends on two measurements (panel and peek); keep the latest of each so either layout recomputes it.
  const measured = useRef({ panel: 0, peek: 0 });
  if (!handleLabel.trim() || [maximumHeight, height].some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) {
    throw new TypeError("SheetPanel requires a handle label and positive finite heights");
  }
  if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) throw new RangeError("SheetPanel safeAreaBottom must be non-negative");
  const settle = (velocityY: number, success: boolean) => {
    "worklet";
    const collapse = velocityY > sheetPanelBehavior.collapseVelocity ||
      (velocityY >= -sheetPanelBehavior.collapseVelocity && translateY.value > collapsedBy.value * sheetPanelBehavior.collapseDistanceRatio);
    const destination = !success ? dragStart.value : collapse ? collapsedBy.value : 0;
    translateY.value = reduced ? withTiming(destination, { duration: 0 }) : withSpring(destination, sheetPanelBehavior.spring);
    scheduleOnRN(setExpanded, destination === 0);
  };
  const start = () => { "worklet"; cancelAnimation(translateY); dragStart.value = translateY.value; };
  const update = (translationY: number) => { "worklet"; translateY.value = clamp(dragStart.value + translationY, 0, collapsedBy.value); };
  const drag = Gesture.Pan().maxPointers(1).onStart(start)
    .onUpdate(event => update(event.translationY)).onEnd((event, success) => settle(event.velocityY, success));
  // A gesture object attaches to one detector; the peek gets its own with the same snap policy. Vertical-only activation
  // leaves taps and horizontal paging inside the summary to their own controls.
  const peekDrag = Gesture.Pan().maxPointers(1).activeOffsetY([-sheetPanelBehavior.activationDistance, sheetPanelBehavior.activationDistance])
    .failOffsetX([-sheetPanelBehavior.activationDistance, sheetPanelBehavior.activationDistance]).onStart(start)
    .onUpdate(event => update(event.translationY)).onEnd((event, success) => settle(event.velocityY, success));
  // Decide ownership before the native scroll begins; reaching the top mid-scroll never folds the sheet.
  const bodyDrag = Gesture.Pan().maxPointers(1).manualActivation(true)
    .onTouchesDown((event, manager) => {
      bodyDragging.value = false;
      const touch = event.allTouches[0];
      if (!touch || event.numberOfTouches !== 1 || scrollY.value > 0) { manager.fail(); return; }
      touchX.value = touch.absoluteX; touchY.value = touch.absoluteY;
    }).onTouchesMove((event, manager) => {
      if (bodyDragging.value) return;
      const touch = event.allTouches[0];
      if (!touch || event.numberOfTouches !== 1) { manager.fail(); return; }
      const dx = touch.absoluteX - touchX.value, dy = touch.absoluteY - touchY.value;
      if (Math.abs(dx) > sheetPanelBehavior.activationDistance || dy < -sheetPanelBehavior.activationDistance) manager.fail();
      else if (dy > sheetPanelBehavior.activationDistance) manager.activate();
    }).onTouchesUp((_event, manager) => { if (!bodyDragging.value) manager.fail(); })
    .onStart(() => { bodyDragging.value = true; start(); })
    .onUpdate(event => update(event.translationY))
    .onEnd((event, success) => settle(event.velocityY, success))
    .onFinalize(() => { bodyDragging.value = false; });
  const bodyGesture = contentGesture ? Gesture.Exclusive(bodyDrag, contentGesture, Gesture.Native()) : Gesture.Exclusive(bodyDrag, Gesture.Native());
  const onScroll = useAnimatedScrollHandler(event => { scrollY.value = Math.max(0, event.contentOffset.y); });
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  // The covered space under a folded panel is still panel, so the body's first line showed there cut in half (2027-01-01
  // Unairplane). It comes in over the first third of the way up.
  const bodyReveal = useAnimatedStyle(() => ({ opacity: collapsedBy.value > 0 ? clamp((1 - translateY.value / collapsedBy.value) * 3, 0, 1) : 1 }));
  useEffect(() => () => cancelAnimation(translateY), [translateY]);
  const shadow = designProfile?.tokens.shadow.floating ?? sheetRecipe.content.shadow;
  const radius = tokens.radius[sheetRecipe.content.radius];
  const edgeWidth = renderSurface ? 0 : resolveOverlayEdgeWidth(sheetRecipe.content, environment.theme, shadow.opacity > 0);
  // Re-measured panels keep their snap: folded stays folded at the new distance, open stays open.
  const refold = () => {
    const previous = collapsedBy.get();
    // Nothing is measured before the first layout, so the opening state decides it.
    const wasCollapsed = previous > 0 ? translateY.get() > previous / 2 : !expanded;
    const next = Math.max(0, measured.current.panel - edgeWidth - control.minTouchTarget - measured.current.peek - safeAreaBottom);
    cancelAnimation(translateY);
    collapsedBy.set(next); translateY.set(wasCollapsed ? next : 0); setExpanded(!wasCollapsed);
  };
  const toggle = () => {
    cancelAnimation(translateY);
    const nextExpanded = translateY.get() > collapsedBy.get() / 2;
    translateY.set(reduced ? withTiming(nextExpanded ? 0 : collapsedBy.get(), { duration: 0 }) : withSpring(nextExpanded ? 0 : collapsedBy.get(), sheetPanelBehavior.spring));
    setExpanded(nextExpanded);
  };
  return <Animated.View testID={testID} style={[{ flexShrink: 1, maxHeight: maximumHeight ?? "100%", height,
    borderTopLeftRadius: radius, borderTopRightRadius: radius,
    // As the modal bottom Sheet: the panel runs into the screen's bottom edge, so no line closes it there.
    ...(edgeWidth ? { borderWidth: edgeWidth, borderBottomWidth: 0, borderColor: resolveColorReference(sheetRecipe.content.border, palette) } : {}),
    ...(renderSurface ? {} : { backgroundColor: resolveColorReference(sheetRecipe.content.background, palette),
      shadowColor: shadow.color, shadowOpacity: shadow.opacity, shadowRadius: shadow.radius,
      shadowOffset: { width: 0, height: shadow.offsetY }, ...resolveNativeShadowElevation(shadow, designProfile !== undefined, 8) }),
  }, layoutStyle, motion]} onLayout={event => {
    const measuredHeight = event.nativeEvent.layout.height;
    measured.current.panel = measuredHeight;
    refold();
    onHeightChange?.(measuredHeight);
  }}>
    {renderSurface ? <View testID={testID ? `${testID}-surface` : undefined} pointerEvents="none" accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: "hidden", borderTopLeftRadius: radius, borderTopRightRadius: radius }]}>
      {renderSurface()}</View> : null}
    <GestureDetector gesture={drag}><Pressable testID={testID ? `${testID}-handle` : undefined}
      accessibilityRole={handleActions?.length ? "adjustable" : "button"} accessibilityLabel={handleLabel}
      accessibilityState={{ expanded }} accessibilityActions={[{ name: "activate" }, ...(handleActions ?? [])]}
      onAccessibilityAction={event => { if (event.nativeEvent.actionName === "activate") toggle(); else onHandleAction?.(event); }}
      onPress={toggle} style={{ height: control.minTouchTarget, alignSelf: "stretch", alignItems: "center", justifyContent: "center" }}>
      <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: sheetRecipe.handle.width, height: sheetRecipe.handle.height,
        borderRadius: tokens.radius[sheetRecipe.handle.radius], backgroundColor: resolveColorReference(sheetRecipe.handle.color, palette) }} />
    </Pressable></GestureDetector>
    {peek != null ? <GestureDetector gesture={peekDrag}><View testID={testID ? `${testID}-peek` : undefined}
      style={{ paddingHorizontal: sheetRecipe.content.paddingHorizontal }}
      onLayout={event => {
        // Only a measurable panel can refold; before its first layout the panel's own onLayout uses this value.
        measured.current.peek = event.nativeEvent.layout.height;
        if (measured.current.panel > 0) refold();
      }}>{peek}</View></GestureDetector> : null}
    {/* Folded panels expose only their handle and peek; keep product artwork mounted but out of view and hit testing. */}
    {overlay ? <View pointerEvents={expanded ? "box-none" : "none"} style={[StyleSheet.absoluteFill, { opacity: expanded ? 1 : 0 }]}
      accessibilityElementsHidden={!expanded} importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}>{overlay}</View> : null}
    <GestureDetector gesture={bodyGesture}><Animated.ScrollView testID={testID ? `${testID}-scroll` : undefined} {...innerScrollYield}
      accessibilityElementsHidden={!expanded} importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
      style={[{ flexGrow: height === undefined ? 0 : 1, flexShrink: 1, overflow: "hidden" }, bodyReveal]}
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: sheetRecipe.content.paddingHorizontal, paddingBottom: sheetRecipe.content.paddingBottom + safeAreaBottom }}
      onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator bounces={false} overScrollMode="never" contentInsetAdjustmentBehavior="never">
      {children}
    </Animated.ScrollView></GestureDetector>
  </Animated.View>;
}
