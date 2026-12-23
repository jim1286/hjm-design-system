import { isValidElement, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, AppState, View, type AccessibilityActionEvent, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { easing } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveAspectRatioDescriptor, type AspectRatioValue } from "@hjmds/design-contracts/components/aspect-ratio";
import {
  lockSwipeDeckAxis,
  resolveSwipeDeckOffset,
  resolveSwipeDeckRelease,
  swipeDeckBehavior,
  swipeDeckFlyTarget,
  swipeDeckHint,
  swipeDeckNextScale,
  swipeDeckRecipe,
  swipeDeckTilt,
  validateSwipeDeck,
  type SwipeDeckActionTone,
  type SwipeDeckAxis,
  type SwipeDeckDirection,
  type SwipeDeckUndoPresentation,
} from "@hjmds/design-contracts/components/swipe-deck";
import type { LucideIcon } from "lucide-react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Button, IconButton } from "./actions.js";
import { Surface, Text } from "./primitives.js";
import { GlyphAppearanceProvider, useGlyphAppearance } from "./internal/glyph-appearance.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";
import { ScreenBodyScrollContext, ScreenBodyViewportContext } from "./internal/screen-body-inset.js";

export type { SwipeDeckActionTone, SwipeDeckDirection, SwipeDeckUndoPresentation };
/** A Lucide component (`Heart`) is drawn in the colour and size of the place it stands in; an element keeps its own. */
export type SwipeDeckIcon = LucideIcon | ReactNode;
export type SwipeDeckAction = Readonly<{ label: string; icon: SwipeDeckIcon; tone?: SwipeDeckActionTone }>;
export type SwipeDeckCommitSource = "swipe" | "button" | "accessibility-action";

/**
 * SwipeDeck (beta): a stack of cards sorted by sliding the top one left or right (and optionally up), with a button row
 * that does the same and cannot be hidden (the path that does not need the gesture). Controlled: the product removes
 * the item in `onCommit`; a card still at `items[0]` after its fly-away was refused and springs back. The meaning of
 * each direction (wording, icon, colour), the cards, loading, haptics and the undo policy are the product's.
 */
export type SwipeDeckProps<T> = Readonly<{
  /** Accessible name of the deck. */
  label: string;
  /** Remaining cards; `items[0]` is on top. */
  items: readonly T[];
  keyExtractor: (item: T) => string;
  renderCard: (item: T, state: Readonly<{ top: boolean }>) => ReactNode;
  /** Screen-reader name of a card. */
  getCardLabel: (item: T) => string;
  actions: Readonly<{ left: SwipeDeckAction; right: SwipeDeckAction; up?: SwipeDeckAction }>;
  onCommit: (key: string, direction: SwipeDeckDirection, source: SwipeDeckCommitSource) => void;
  /** Once each time a drag crosses the commit distance or comes back under it: the product's haptic. */
  onArmedChange?: (direction: SwipeDeckDirection | null) => void;
  /**
   * Undo: `onUndo` and `undoLabel` together or none; the default `icon` presentation also needs `undoIcon`.
   * `canUndo={false}` disables it.
   */
  onUndo?: () => void;
  undoLabel?: string;
  undoIcon?: SwipeDeckIcon;
  /**
   * `text`: the undo as a small ghost Button showing `undoLabel`, for a deck whose undo glyph alone would not say what
   * it does (2026-12-13 Utilverse quiz); it takes no `undoIcon` (refused at runtime). Default `icon`
   * (`swipeDeckRecipe.defaults.undoPresentation`): the icon-only ghost IconButton.
   */
  undoPresentation?: SwipeDeckUndoPresentation;
  canUndo?: boolean;
  /** Shown in the card area once no card is left. */
  empty: ReactNode;
  /**
   * Card area: this ratio (width ÷ height) at the slot's width, or smaller at the same ratio, centred, where the height
   * is short: in a bounded column the deck shrinks with the space it gets, and in a screen-scrolled ScreenLayout body it
   * ends inside the viewport (card at least `swipeDeckRecipe.card.minHeight`). The button row always keeps its size.
   * Default `portrait` (3:4).
   */
  cardAspectRatio?: AspectRatioValue;
  disabled?: boolean;
  /** `false` while the screen is out of focus: no drag, a flying card lands at once. */
  active?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

type Size = Readonly<{ width: number; height: number }>;
type Leaving<T> = Readonly<{
  item: T; key: string; direction: SwipeDeckDirection; source: SwipeDeckCommitSource; from: Readonly<{ x: number; y: number }>; nonce: number;
}>;
// The UI thread keeps the locked axis and the armed direction as numbers: shared values hold plain data.
const axisCodes = [null, "x", "y"] as const;
const directionCodes = [null, "left", "right", "up"] as const;
const axisOf = (code: number): SwipeDeckAxis => {
  "worklet";
  return axisCodes[code] ?? null;
};
const announce = (text: string) => {
  if (AppState.currentState === "active") AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
};

const isLucideIcon = (icon: SwipeDeckIcon): icon is LucideIcon =>
  typeof icon === "function" || (typeof icon === "object" && icon !== null && !isValidElement(icon) && "render" in icon);

/** The same icon stands on a filled button and in a tinted pill, so one element cannot carry the right ink for both. */
function DeckGlyph({ icon }: Readonly<{ icon: SwipeDeckIcon }>) {
  const { color, size } = useGlyphAppearance();
  return isLucideIcon(icon) ? <LucideGlyph icon={icon} size={size} color={color} /> : icon;
}

export function SwipeDeck<T>({
  label, items, keyExtractor, renderCard, getCardLabel, actions, onCommit, onArmedChange, onUndo, undoLabel, undoIcon, canUndo = true,
  undoPresentation = swipeDeckRecipe.defaults.undoPresentation,
  empty, cardAspectRatio = swipeDeckRecipe.defaults.cardAspectRatio, disabled = false, active = true, layoutStyle,
}: SwipeDeckProps<T>) {
  const keys = items.map(keyExtractor);
  validateSwipeDeck({
    label,
    keys,
    actionLabels: [actions.left.label, actions.right.label, ...(actions.up ? [actions.up.label] : [])],
    undo: {
      handler: onUndo !== undefined,
      label: undoLabel !== undefined && (undoPresentation === "text" || undoIcon !== undefined),
      presentation: undoPresentation,
      icon: undoIcon !== undefined,
    },
  });
  const ratio = resolveAspectRatioDescriptor({ ratio: cardAspectRatio }).ratio;
  const { environment, palette } = useHjmNativeTheme();
  const reduced = environment.reducedMotion;
  const up = actions.up !== undefined;
  const [size, setSize] = useState<Size | null>(null);
  const [leaving, setLeaving] = useState<Leaving<T> | null>(null);
  const [armed, setArmedState] = useState<SwipeDeckDirection | null>(null);
  // In a screen-scrolled body the deck must end inside its viewport: where it starts in the scroll content and how tall
  // the button row is decide the card's room. Before both are known the card area is laid out but no card is drawn, as
  // before the first measurement, so a card never shows at the width-only size and then shrinks.
  const bodyScroll = useContext(ScreenBodyScrollContext);
  const bodyViewport = useContext(ScreenBodyViewportContext);
  const viewport = bodyScroll === "screen" ? bodyViewport : null;
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const [deckTop, setDeckTop] = useState<number | null>(null);
  const [buttonsHeight, setButtonsHeight] = useState<number | null>(null);
  const [undoWidth, setUndoWidth] = useState(0);

  // The leaving card is drawn by its own layer, so the deck hides its key until it lands; the next card is grabbable
  // at once.
  const visible = leaving ? items.filter((item) => keyExtractor(item) !== leaving.key) : items;
  const top = visible[0];
  const behind = visible[1];
  const topKey = top === undefined ? null : keyExtractor(top);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const axisCode = useSharedValue(0);
  const armedCode = useSharedValue(0);
  // The top card's own scale: 1, except right after a rest commit, when it grows from where the card behind stood.
  const topScale = useSharedValue(1);

  const latest = useRef({ items, keyExtractor, getCardLabel, onArmedChange, onCommit, visible, size, leaving });
  latest.current = { items, keyExtractor, getCardLabel, onArmedChange, onCommit, visible, size, leaving };
  const returning = useRef<Readonly<{ key: string; from: Readonly<{ x: number; y: number }> }> | null>(null);
  const announceNext = useRef(false);
  const promoteNext = useRef(false);
  const nonce = useRef(0);

  const setArmed = useCallback((code: number) => {
    const direction = directionCodes[code] ?? null;
    setArmedState(direction);
    latest.current.onArmedChange?.(direction);
  }, []);

  const land = useCallback((key: string) => {
    const { items: current, keyExtractor: keyOf, size: measured, leaving: flying } = latest.current;
    // A card still on top after its fly-away was refused by the product: it comes back from where it went.
    if (flying?.key === key && current[0] !== undefined && keyOf(current[0]) === key && measured) {
      returning.current = { key, from: swipeDeckFlyTarget(flying.direction, measured.width, measured.height) };
    }
    setLeaving((previous) => (previous?.key === key ? null : previous));
  }, []);

  const commit = useCallback((direction: SwipeDeckDirection, source: SwipeDeckCommitSource, from: Readonly<{ x: number; y: number }>) => {
    const { visible: shown, keyExtractor: keyOf, leaving: flying } = latest.current;
    const item = shown[0];
    if (item === undefined) return;
    const key = keyOf(item);
    // One leaving layer: a second commit before the first lands drops the first (it is already past the edge).
    if (flying) land(flying.key);
    nonce.current += 1;
    setLeaving({ item, key, direction, source, from, nonce: nonce.current });
    announceNext.current = true;
    // A swipe already grew the card behind with the drag; a button or accessibility action did not.
    promoteNext.current = source !== "swipe";
    if (armedCode.value !== 0) { armedCode.value = 0; setArmed(0); }
    latest.current.onCommit(key, direction, source);
  }, [armedCode, land, setArmed]);
  const commitFromSwipe = useCallback((direction: SwipeDeckDirection, x: number, y: number) => commit(direction, "swipe", { x, y }), [commit]);

  // A new top card starts centred, unless it is the refused card coming back. Runs before paint so the card that took
  // the place never flashes at the previous card's offset.
  useLayoutEffect(() => {
    cancelAnimation(tx);
    cancelAnimation(ty);
    cancelAnimation(topScale);
    axisCode.value = 0;
    const back = returning.current;
    returning.current = null;
    const promote = promoteNext.current;
    promoteNext.current = false;
    if (promote && !back && !reduced && active) {
      topScale.value = swipeDeckBehavior.nextScale;
      topScale.value = withTiming(1, { duration: swipeDeckBehavior.promote.duration, easing: Easing.bezier(...easing[swipeDeckBehavior.promote.easing]) });
    } else {
      topScale.value = 1;
    }
    if (back && back.key === topKey && !reduced && active) {
      const spring = { ...swipeDeckBehavior.settle, overshootClamping: true };
      tx.value = back.from.x;
      ty.value = back.from.y;
      tx.value = withSpring(0, spring);
      ty.value = withSpring(0, spring);
    } else {
      tx.value = 0;
      ty.value = 0;
    }
    if (announceNext.current) {
      announceNext.current = false;
      if (top !== undefined) announce(getCardLabel(top));
    }
    // Keyed on the top card only: the rest are read when it changes.
  }, [topKey]);
  useEffect(() => () => { cancelAnimation(tx); cancelAnimation(ty); cancelAnimation(topScale); }, [tx, ty, topScale]);
  useEffect(() => {
    if (active) return;
    cancelAnimation(tx);
    cancelAnimation(ty);
    cancelAnimation(topScale);
    tx.value = 0;
    ty.value = 0;
    topScale.value = 1;
  }, [active, tx, ty, topScale]);

  const width = size?.width ?? 0;
  const height = size?.height ?? 0;
  const draggable = !reduced && !disabled && active && top !== undefined && width > 0;
  const settle = { ...swipeDeckBehavior.settle, overshootClamping: true };
  // The callbacks are chained straight onto `Gesture.Pan()`: the worklets Babel plugin turns gesture callbacks into UI
  // thread worklets only in a chain that starts at a `Gesture.*()` call. Until 2026-12-13 they were chained onto a
  // reassigned `pan` variable, so they stayed plain JS functions and Gesture Handler ran the whole drag on the JS thread
  // (its "None of the callbacks in the gesture are worklets" path), against this file's and the contract's design; found
  // while chasing the Utilverse device report that the quiz deck did not follow the finger. The configuration follows
  // the callbacks, as SwipeActions does.
  const pan = Gesture.Pan()
    .onStart(() => {
      // A card caught while springing back continues from where it is. The y offset toward a direction without an
      // action is stored resisted; undo the resistance so the drag resumes under the finger.
      cancelAnimation(tx);
      cancelAnimation(ty);
      startX.value = tx.value;
      startY.value = ty.value < 0 && up ? ty.value : ty.value / swipeDeckBehavior.edgeResistance;
      axisCode.value = 0;
    })
    .onUpdate((event) => {
      const dx = startX.value + event.translationX;
      const dy = startY.value + event.translationY;
      if (axisCode.value === 0) {
        const locked = lockSwipeDeckAxis(dx, dy);
        axisCode.value = locked === "x" ? 1 : locked === "y" ? 2 : 0;
      }
      const offset = resolveSwipeDeckOffset(axisOf(axisCode.value), dx, dy, up);
      tx.value = offset.x;
      ty.value = offset.y;
      const hint = swipeDeckHint(axisOf(axisCode.value), offset.x, offset.y, width, up);
      const code = hint?.armed ? directionCodes.indexOf(hint.direction) : 0;
      if (code !== armedCode.value) {
        armedCode.value = code;
        scheduleOnRN(setArmed, code);
      }
    })
    .onEnd((event) => {
      // Gesture Handler reports px/s; the contract's thresholds are px/ms.
      const direction = resolveSwipeDeckRelease({
        axis: axisOf(axisCode.value), dx: tx.value, dy: ty.value, vx: event.velocityX / 1000, vy: event.velocityY / 1000, width, up,
      });
      if (direction) {
        scheduleOnRN(commitFromSwipe, direction, tx.value, ty.value);
        return;
      }
      tx.value = withSpring(0, { ...settle, velocity: event.velocityX });
      ty.value = withSpring(0, { ...settle, velocity: event.velocityY });
      if (armedCode.value !== 0) {
        armedCode.value = 0;
        scheduleOnRN(setArmed, 0);
      }
    })
    .enabled(draggable)
    .maxPointers(1);
  // Without an up action the deck yields vertical drags to a scroll view around it.
  if (up) pan.minDistance(swipeDeckBehavior.axisLockPx);
  else pan.activeOffsetX([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]).failOffsetY([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]);

  const topStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotate: `${swipeDeckTilt(tx.value, width)}deg` }, { scale: topScale.value }],
  }));
  const behindStyle = useAnimatedStyle(() => ({ transform: [{ scale: swipeDeckNextScale(tx.value, ty.value, width) }] }));

  const measure = (event: LayoutChangeEvent) => {
    const next = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height };
    setSize((previous) => (previous && previous.width === next.width && previous.height === next.height ? previous : next));
  };
  // Where the deck starts in the body's scroll content, read again when the viewport changes (a keyboard, a host that
  // resized the body) and when the deck itself lays out.
  const placeInBody = useCallback(() => {
    const content = viewport?.content();
    if (!content || !rootRef.current) return;
    rootRef.current.measureLayout(content, (_x, y) => setDeckTop((previous) => (previous === y ? previous : y)));
  }, [viewport]);
  useEffect(placeInBody, [placeInBody]);
  const cardRoom = viewport && viewport.visibleBottom !== null && deckTop !== null && buttonsHeight !== null
    ? Math.max(swipeDeckRecipe.card.minHeight, viewport.visibleBottom - deckTop - swipeDeckRecipe.gap - buttonsHeight)
    : null;
  const placed = viewport === null || cardRoom !== null;
  const accessibilityActions = [
    { name: "swipe-left", label: actions.left.label },
    { name: "swipe-right", label: actions.right.label },
    ...(actions.up ? [{ name: "swipe-up", label: actions.up.label }] : []),
  ];
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const names: Readonly<Record<string, SwipeDeckDirection>> = { "swipe-left": "left", "swipe-right": "right", "swipe-up": "up" };
    const direction = names[event.nativeEvent.actionName];
    if (direction && !disabled && active && (direction !== "up" || up)) commit(direction, "accessibility-action", { x: 0, y: 0 });
  };
  const press = (direction: SwipeDeckDirection) => () => commit(direction, "button", { x: tx.value, y: ty.value });
  const card = swipeDeckRecipe.card;
  const frame = (item: T, isTop: boolean) => (
    <Surface tone={card.tone} radius={card.radius} bordered elevation="none" padding="none" layoutStyle={{ flex: 1 }}>
      {renderCard(item, { top: isTop })}
    </Surface>
  );
  const buttonTone = (action: SwipeDeckAction) => swipeDeckRecipe.actionTones[action.tone ?? swipeDeckRecipe.defaults.tone].button;
  const order: readonly SwipeDeckDirection[] = up ? ["left", "up", "right"] : ["left", "right"];

  const undo = onUndo && undoLabel !== undefined && undoPresentation === "text" ? (
    <Button size={swipeDeckRecipe.buttons.undo.text.size} tone={swipeDeckRecipe.buttons.undo.text.tone}
      disabled={!canUndo || disabled || !active} onPress={onUndo}>{undoLabel}</Button>
  ) : onUndo && undoLabel !== undefined && undoIcon !== undefined ? (
    <IconButton label={undoLabel} size={swipeDeckRecipe.buttons.undo.size} tone={swipeDeckRecipe.buttons.undo.tone}
      disabled={!canUndo || disabled || !active} onPress={onUndo}><DeckGlyph icon={undoIcon} /></IconButton>
  ) : null;

  return (
    // The root and the card area shrink in a bounded column; the area keeps its ratio as it does (Yoga sizes the cross
    // axis from the ratio after flexing) and centres. A screen body's room caps it the same way (`maxHeight`).
    <View ref={rootRef} onLayout={viewport ? placeInBody : undefined} accessibilityLabel={label}
      style={[{ alignSelf: "stretch", flexShrink: 1, gap: swipeDeckRecipe.gap }, layoutStyle]}>
      <View onLayout={measure} style={{ width: "100%", aspectRatio: ratio, flexShrink: 1, alignSelf: "center", ...(cardRoom === null ? {} : { maxHeight: cardRoom }) }}>
        {size && placed ? (
          <>
            {/* The empty state takes the card area once the last card is committed, under the one still flying away. */}
            {top === undefined ? <View style={[fill, { alignItems: "center", justifyContent: "center" }]}>{empty}</View> : null}
            {behind !== undefined ? (
              <Animated.View key={keyExtractor(behind)} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                style={[fill, behindStyle]}>
                {frame(behind, false)}
              </Animated.View>
            ) : null}
            {top !== undefined && topKey !== null ? (
              <GestureDetector gesture={pan}>
                <Animated.View
                  key={topKey}
                  accessible
                  accessibilityLabel={getCardLabel(top)}
                  accessibilityActions={disabled ? [] : accessibilityActions}
                  onAccessibilityAction={onAccessibilityAction}
                  style={[fill, topStyle]}
                >
                  {frame(top, true)}
                  {(["left", "right", ...(up ? ["up"] as const : [])] as const).map((direction) => (
                    <DeckHint key={direction} direction={direction} action={actions[direction]!} tx={tx} ty={ty} axisCode={axisCode}
                      width={width} up={up} palette={palette} />
                  ))}
                </Animated.View>
              </GestureDetector>
            ) : null}
            {leaving ? (
              <LeavingCard key={`${leaving.key}:${leaving.nonce}`} leaving={leaving} size={{ width, height }} reduced={reduced} active={active}
                onLand={land} hint={<HintPill action={actions[leaving.direction]!} palette={palette} />}>
                {frame(leaving.item, false)}
              </LeavingCard>
            ) : null}
          </>
        ) : null}
      </View>
      {/* Fixed left-to-right: the buttons stand where the matching swipe goes, which RTL does not mirror. */}
      <View onLayout={viewport ? (event) => setButtonsHeight(event.nativeEvent.layout.height) : undefined}
        style={{ flexDirection: "row", direction: "ltr", alignItems: "center", justifyContent: "center", gap: swipeDeckRecipe.buttons.gap }}>
        {undo ? <View testID="hjm-swipe-deck-undo" onLayout={(event) => setUndoWidth(event.nativeEvent.layout.width)}>{undo}</View> : null}
        {order.map((direction) => {
          const action = actions[direction]!;
          return (
            <IconButton key={direction} label={action.label} size={swipeDeckRecipe.buttons.size} tone={buttonTone(action)}
              selected={armed === direction} disabled={disabled || !active || top === undefined} onPress={press(direction)}>
              <DeckGlyph icon={action.icon} />
            </IconButton>
          );
        })}
        {/* The undo's width again on the far side, so the direction buttons stand in the middle of the deck. It takes the
            row's gap into itself and gives way first where the row is short. */}
        {undo ? <View testID="hjm-swipe-deck-balance" style={{ flexShrink: 1, width: undoWidth + swipeDeckRecipe.buttons.gap, marginLeft: -swipeDeckRecipe.buttons.gap }} /> : null}
      </View>
    </View>
  );
}

const fill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

type SharedNumber = ReturnType<typeof useSharedValue<number>>;
type HintProps = Readonly<{
  direction: SwipeDeckDirection; action: SwipeDeckAction; tx: SharedNumber; ty: SharedNumber; axisCode: SharedNumber;
  width: number; up: boolean; palette: ReturnType<typeof useHjmNativeTheme>["palette"];
}>;

/**
 * The direction's flat pill (Tag size, no tilted stamp border) in the corner away from the drag: dragging right shows
 * it top-left, left top-right, up at the bottom centre. Its opacity is the hint progress.
 */
function DeckHint({ direction, action, tx, ty, axisCode, width, up, palette }: HintProps) {
  const style = useAnimatedStyle(() => {
    const hint = swipeDeckHint(axisOf(axisCode.value), tx.value, ty.value, width, up);
    return { opacity: hint?.direction === direction ? hint.progress : 0 };
  });
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: "absolute", ...hintPlace(direction) }, style]}>
      <HintPill action={action} palette={palette} />
    </Animated.View>
  );
}

/** The corner away from the motion: right → top-left, left → top-right, up → bottom centre. */
function hintPlace(direction: SwipeDeckDirection) {
  const inset = swipeDeckRecipe.hint.inset;
  return direction === "right" ? { top: inset, left: inset }
    : direction === "left" ? { top: inset, right: inset }
    : { bottom: inset, left: 0, right: 0, alignItems: "center" as const };
}

function HintPill({ action, palette }: Readonly<{ action: SwipeDeckAction; palette: HintProps["palette"] }>) {
  const recipe = swipeDeckRecipe.hint;
  const colors = swipeDeckRecipe.actionTones[action.tone ?? swipeDeckRecipe.defaults.tone].hint;
  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: recipe.gap, minHeight: recipe.minHeight, paddingHorizontal: recipe.paddingHorizontal,
      borderRadius: recipe.minHeight, borderWidth: recipe.borderWidth,
      backgroundColor: resolveColorReference(colors.background, palette), borderColor: resolveColorReference(colors.border, palette),
    }}>
      <View style={{ width: recipe.iconSize, height: recipe.iconSize, alignItems: "center", justifyContent: "center" }}>
        <GlyphAppearanceProvider color={resolveColorReference(colors.content, palette)} size={recipe.iconSize}><DeckGlyph icon={action.icon} /></GlyphAppearanceProvider>
      </View>
      <Text variant={recipe.textVariant} numberOfLines={1} style={{ color: resolveColorReference(colors.content, palette) }}>{action.label}</Text>
    </View>
  );
}

type LeavingProps<T> = Readonly<{
  leaving: Leaving<T>; size: Size; reduced: boolean; active: boolean; onLand: (key: string) => void; hint: ReactNode; children: ReactNode;
}>;

/**
 * The committed card on its own layer: no touches, hidden from assistive tech, flying to `swipeDeckFlyTarget` with the
 * exit curve — `fly` (`motion.normal`) when it continues a swipe, `flyFromRest` (`motion.slow`) when a button or an
 * accessibility action started it at rest. It carries the direction's pill, already shown after a swipe and fading in
 * over `flyHintIn` from rest. Reduced motion fades the card where it stands over `motion.fast`, without the pill.
 */
function LeavingCard<T>({ leaving, size, reduced, active, onLand, hint, children }: LeavingProps<T>) {
  const fromRest = leaving.source !== "swipe";
  const x = useSharedValue(leaving.from.x);
  const y = useSharedValue(leaving.from.y);
  const rotate = useSharedValue(swipeDeckTilt(leaving.from.x, size.width));
  const fade = useSharedValue(1);
  const hintOpacity = useSharedValue(fromRest ? 0 : 1);
  const key = leaving.key;
  useEffect(() => {
    if (!active) { onLand(key); return; }
    const done = (finished?: boolean) => {
      "worklet";
      if (finished) scheduleOnRN(onLand, key);
    };
    if (reduced) {
      fade.value = withTiming(0, { duration: swipeDeckBehavior.reducedMotionDuration }, done);
    } else {
      const target = swipeDeckFlyTarget(leaving.direction, size.width, size.height);
      const flight = fromRest ? swipeDeckBehavior.flyFromRest : swipeDeckBehavior.fly;
      const timing = { duration: flight.duration, easing: Easing.bezier(...easing[flight.easing]) };
      x.value = withTiming(target.x, timing, done);
      y.value = withTiming(target.y, timing);
      rotate.value = withTiming(target.rotate, timing);
      if (fromRest) {
        hintOpacity.value = withTiming(1, { duration: swipeDeckBehavior.flyHintIn.duration, easing: Easing.bezier(...easing[swipeDeckBehavior.flyHintIn.easing]) });
      }
    }
    return () => { cancelAnimation(x); cancelAnimation(y); cancelAnimation(rotate); cancelAnimation(fade); cancelAnimation(hintOpacity); };
    // Started once per leaving card (the layer is keyed by it); `active` turning false lands it at once.
  }, [active]);
  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${rotate.value}deg` }],
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: hintOpacity.value }));
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[fill, style]}>
      {children}
      {reduced ? null : (
        <Animated.View testID="hjm-swipe-deck-leaving-hint" style={[{ position: "absolute", ...hintPlace(leaving.direction) }, hintStyle]}>{hint}</Animated.View>
      )}
    </Animated.View>
  );
}
