import { isValidElement, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, AppState, View, type AccessibilityActionEvent, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, makeMutable, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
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
import { steadySize, useContainerWidth, useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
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
type Role = "behind" | "top" | "leaving";
type Point = Readonly<{ x: number; y: number }>;
type Leaving<T> = Readonly<{
  item: T; key: string; direction: SwipeDeckDirection; source: SwipeDeckCommitSource; from: Point; nonce: number;
}>;
type CardMotion = Readonly<Record<
  "x" | "y" | "startX" | "startY" | "axisCode" | "scale" | "fade" | "rotate" | "flying" | "restHint", SharedValue<number>
>>;
/**
 * A card owns its motion for as long as it is drawn, whichever place it holds. With one set of values per place, a card
 * that changed place had to be mounted anew to take the other set, and its photo was read again and stood blank
 * (2026-12 captures).
 */
const createMotion = (): CardMotion => ({
  x: makeMutable(0), y: makeMutable(0), startX: makeMutable(0), startY: makeMutable(0), axisCode: makeMutable(0),
  scale: makeMutable(1), fade: makeMutable(1), rotate: makeMutable(0),
  /** 1 while the card flies away: its tilt then follows `rotate`, and its pan callbacks do nothing. */
  flying: makeMutable(0),
  /** The leaving pill's own opacity when the flight started at rest. */
  restHint: makeMutable(0),
});
const cancelMotion = (motion: CardMotion) => { for (const value of Object.values(motion)) cancelAnimation(value); };
/** Centred, untilted and opaque, with nothing running. */
const restMotion = (motion: CardMotion) => {
  cancelMotion(motion);
  for (const value of [motion.x, motion.y, motion.axisCode, motion.flying, motion.restHint]) value.value = 0;
  for (const value of [motion.scale, motion.fade]) value.value = 1;
};
const settleSpring = { ...swipeDeckBehavior.settle, overshootClamping: true };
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
  const areaRef = useRef<ComponentRef<typeof View>>(null), buttonsRef = useRef<ComponentRef<typeof View>>(null), undoRef = useRef<ComponentRef<typeof View>>(null);
  // Its own width again across the centred row moves it.
  const { width: undoWidth, onWidthLayout: onUndoLayout } = useContainerWidth(undoRef, undefined, steadySize);

  // The leaving card is drawn above the others until it lands, so the deck leaves its key out of the rest; the next card
  // is grabbable at once.
  const visible = leaving ? items.filter((item) => keyExtractor(item) !== leaving.key) : items;
  const top = visible[0];
  const behind = visible[1];
  const topKey = top === undefined ? null : keyExtractor(top);

  const armedCode = useSharedValue(0);
  const motions = useRef(new Map<string, CardMotion>()).current;
  const motionOf = (key: string) => {
    const known = motions.get(key);
    if (known) return known;
    const made = createMotion();
    motions.set(key, made);
    return made;
  };

  const latest = useRef({ keyExtractor, onArmedChange, onCommit, visible, leaving });
  latest.current = { keyExtractor, onArmedChange, onCommit, visible, leaving };
  const announceNext = useRef(false);
  const nonce = useRef(0);

  const setArmed = useCallback((code: number) => {
    const direction = directionCodes[code] ?? null;
    setArmedState(direction);
    latest.current.onArmedChange?.(direction);
  }, []);

  // A card still on top after its fly-away was refused by the product: it is drawn as the top card again and springs back.
  const land = useCallback((key: string) => setLeaving((previous) => (previous?.key === key ? null : previous)), []);

  /** `key` is the card the person acted on; false when it is not the one on top. */
  const commit = useCallback((key: string, direction: SwipeDeckDirection, source: SwipeDeckCommitSource, from: Point) => {
    const { visible: shown, keyExtractor: keyOf, leaving: flying } = latest.current;
    const item = shown[0];
    if (item === undefined || keyOf(item) !== key) return false;
    // One leaving layer: a second commit before the first lands drops the first (it is already past the edge).
    if (flying) land(flying.key);
    nonce.current += 1;
    const made = { item, key, direction, source, from, nonce: nonce.current };
    setLeaving(made);
    // Noted before React renders it: on a busy JS thread a card caught and flicked again has two releases waiting, and
    // both ran on the last render's cards, committing the one card twice.
    latest.current = { ...latest.current, visible: shown.slice(1), leaving: made };
    announceNext.current = true;
    if (armedCode.value !== 0) { armedCode.value = 0; setArmed(0); }
    latest.current.onCommit(key, direction, source);
    return true;
  }, [armedCode, land, setArmed]);
  const commitFromSwipe = useCallback((key: string, direction: SwipeDeckDirection, x: number, y: number) => {
    if (commit(key, direction, "swipe", { x, y })) return;
    // The release reached the JS thread after the card had left the top (a button took it, or the product changed the
    // list): it must not commit whichever card stands there now. If the card only went behind, it goes back to the centre.
    const motion = motions.get(key);
    if (motion && latest.current.leaving?.key !== key) restMotion(motion);
  }, [commit, motions]);

  // Keyed on the top card only: the name is read when it changes.
  useLayoutEffect(() => {
    if (!announceNext.current) return;
    announceNext.current = false;
    if (top !== undefined) announce(getCardLabel(top));
  }, [topKey]);

  const width = size?.width ?? 0;
  const height = size?.height ?? 0;
  const draggable = !reduced && !disabled && active && top !== undefined && width > 0;
  const measure = (next: Size) => {
    // A hidden parent lays the deck out at 0; the cards keep the size they had.
    if (next.width <= 0) return;
    setSize((previous) => (previous && previous.width === next.width && previous.height === next.height ? previous : { width: next.width, height: next.height }));
  };
  // The size, the place and the button row are read before the first paint: from onLayout alone the deck was empty for
  // several frames (2026-12-23). The area is read after every commit until onLayout answers, because the room the others
  // leave (`cardRoom`) changes it.
  const laidOut = useRef(false);
  useMeasureBeforePaint(areaRef, () => !laidOut.current, measure);
  useMeasureBeforePaint(buttonsRef, viewport !== null && buttonsHeight === null, (frame) => setButtonsHeight(frame.height));
  // Where the deck starts in the body's scroll content, read again when the viewport changes (a keyboard, a host that
  // resized the body) and when the deck itself lays out.
  const placeInBody = useCallback(() => {
    const content = viewport?.content();
    if (!content || !rootRef.current) return;
    rootRef.current.measureLayout(content, (_x, y) => setDeckTop((previous) => (previous === y ? previous : y)));
  }, [viewport]);
  useLayoutEffect(placeInBody, [placeInBody]);
  const cardRoom = viewport && viewport.visibleBottom !== null && deckTop !== null && buttonsHeight !== null
    ? Math.max(swipeDeckRecipe.card.minHeight, viewport.visibleBottom - deckTop - swipeDeckRecipe.gap - buttonsHeight)
    : null;
  const placed = viewport === null || cardRoom !== null;
  // Back to front. A card moves along this list by its key alone ([b, a] → [c, b, a leaving] → [c, b]) and every role
  // draws the same tree, so React keeps its views, and the photos in them, through a commit.
  const drawn: readonly Readonly<{ key: string; item: T; role: Role }>[] = size && placed ? [
    ...(behind !== undefined ? [{ key: keyExtractor(behind), item: behind, role: "behind" as const }] : []),
    ...(top !== undefined && topKey !== null ? [{ key: topKey, item: top, role: "top" as const }] : []),
    ...(leaving ? [{ key: leaving.key, item: leaving.item, role: "leaving" as const }] : []),
  ] : [];
  useLayoutEffect(() => {
    const kept = new Set(drawn.map(({ key }) => key));
    for (const [key, motion] of motions) {
      if (kept.has(key)) continue;
      cancelMotion(motion);
      motions.delete(key);
    }
  });
  useEffect(() => () => { for (const motion of motions.values()) cancelMotion(motion); }, [motions]);
  const topPoint = (): Point => {
    const motion = topKey === null ? undefined : motions.get(topKey);
    return { x: motion?.x.value ?? 0, y: motion?.y.value ?? 0 };
  };
  const accessibilityActions = [
    { name: "swipe-left", label: actions.left.label },
    { name: "swipe-right", label: actions.right.label },
    ...(actions.up ? [{ name: "swipe-up", label: actions.up.label }] : []),
  ];
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const names: Readonly<Record<string, SwipeDeckDirection>> = { "swipe-left": "left", "swipe-right": "right", "swipe-up": "up" };
    const direction = names[event.nativeEvent.actionName];
    if (direction && !disabled && active && (direction !== "up" || up) && topKey !== null) commit(topKey, direction, "accessibility-action", topPoint());
  };
  const press = (direction: SwipeDeckDirection) => () => { if (topKey !== null) commit(topKey, direction, "button", topPoint()); };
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
      <View ref={areaRef} onLayout={({ nativeEvent: { layout } }: LayoutChangeEvent) => { if (layout.width > 0) laidOut.current = true; measure(layout); }}
        style={{ width: "100%", aspectRatio: ratio, flexShrink: 1, alignSelf: "center", ...(cardRoom === null ? {} : { maxHeight: cardRoom }) }}>
        {size && placed ? (
          <>
            {/* The empty state takes the card area once the last card is committed, under the one still flying away. */}
            {top === undefined ? <View style={[fill, { alignItems: "center", justifyContent: "center" }]}>{empty}</View> : null}
            {drawn.map(({ key, item, role }) => (
              <DeckCard key={key} itemKey={key} role={role} motion={motionOf(key)}
                front={role === "behind" && topKey !== null ? motionOf(topKey) : null}
                leaving={leaving} width={width} height={height} up={up} reduced={reduced} active={active}
                draggable={draggable} armedCode={armedCode} setArmed={setArmed} onSwipe={commitFromSwipe} onLand={land}
                name={getCardLabel(item)} accessibilityActions={disabled ? [] : accessibilityActions} onAccessibilityAction={onAccessibilityAction}
                actions={actions} palette={palette}>
                {renderCard(item, { top: role === "top" })}
              </DeckCard>
            ))}
          </>
        ) : null}
      </View>
      {/* Fixed left-to-right: the buttons stand where the matching swipe goes, which RTL does not mirror. */}
      <View ref={buttonsRef} onLayout={viewport ? (event) => setButtonsHeight(event.nativeEvent.layout.height) : undefined}
        style={{ flexDirection: "row", direction: "ltr", alignItems: "center", justifyContent: "center", gap: swipeDeckRecipe.buttons.gap }}>
        {undo ? <View ref={undoRef} testID="hjm-swipe-deck-undo" onLayout={(event) => onUndoLayout(event.nativeEvent.layout.width)}>{undo}</View> : null}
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
        {undo ? <View testID="hjm-swipe-deck-balance" style={{ flexShrink: 1, width: (undoWidth ?? 0) + swipeDeckRecipe.buttons.gap, marginLeft: -swipeDeckRecipe.buttons.gap }} /> : null}
      </View>
    </View>
  );
}

const fill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

type Palette = ReturnType<typeof useHjmNativeTheme>["palette"];
type DeckCardProps = Readonly<{
  itemKey: string; role: Role; motion: CardMotion;
  /** The top card's motion while this card stands behind it: it grows with that card's offset. */
  front: CardMotion | null;
  leaving: Leaving<unknown> | null;
  width: number; height: number; up: boolean; reduced: boolean; active: boolean; draggable: boolean;
  armedCode: SharedValue<number>; setArmed: (code: number) => void;
  onSwipe: (key: string, direction: SwipeDeckDirection, x: number, y: number) => void; onLand: (key: string) => void;
  name: string; accessibilityActions: readonly Readonly<{ name: string; label: string }>[];
  onAccessibilityAction: (event: AccessibilityActionEvent) => void;
  actions: SwipeDeckProps<unknown>["actions"]; palette: Palette; children: ReactNode;
}>;

/**
 * One card, in the same tree whether it stands behind, on top or is leaving: only props change with the role. Only the
 * top card takes touches and is read by assistive tech.
 *
 * Leaving, it flies to `swipeDeckFlyTarget` with the exit curve — `fly` (`motion.normal`) when it continues a swipe,
 * `flyFromRest` (`motion.slow`) when a button or an accessibility action started it at rest. It carries the direction's
 * pill, going on from the drag's after a swipe and fading in over `flyHintIn` from rest. Reduced motion fades the card
 * where it stands over `motion.fast`, without the pill.
 */
function DeckCard({
  itemKey, role, motion, front, leaving, width, height, up, reduced, active, draggable, armedCode, setArmed, onSwipe, onLand,
  name, accessibilityActions, onAccessibilityAction, actions, palette, children,
}: DeckCardProps) {
  const { x, y, startX, startY, axisCode, scale, fade, rotate, flying, restHint } = motion;
  const frontX = front?.x, frontY = front?.y;
  const isTop = role === "top";
  const previousRole = useRef<Role | null>(null);

  // Every movement a change of role starts is started here, in one layout effect: React runs all layout cleanups of a
  // commit before its new layout effects, so the flight is cancelled first and the spring back starts after it. A flight
  // in a passive effect would be cleaned up later than that and would stop the spring, leaving a refused card off screen.
  useLayoutEffect(() => {
    const before = previousRole.current;
    previousRole.current = role;
    if (role === "leaving" && leaving) {
      if (!active) { onLand(itemKey); return; }
      // The tilt goes on from where the drag left it.
      if (before !== "leaving") rotate.value = swipeDeckTilt(x.value, width);
      flying.value = 1;
      const done = (finished?: boolean) => {
        "worklet";
        if (finished) scheduleOnRN(onLand, itemKey);
      };
      if (reduced) {
        fade.value = withTiming(0, { duration: swipeDeckBehavior.reducedMotionDuration }, done);
      } else {
        const fromRest = leaving.source !== "swipe";
        const target = swipeDeckFlyTarget(leaving.direction, width, height);
        const flight = fromRest ? swipeDeckBehavior.flyFromRest : swipeDeckBehavior.fly;
        const timing = { duration: flight.duration, easing: Easing.bezier(...easing[flight.easing]) };
        // The landing is heard on the axis the card flies along. An upward flight keeps x where it is, and Reanimated ends
        // an animation that is already at its target at once (valueSetter.ts), which took the card away before it flew.
        const upward = leaving.direction === "up";
        x.value = withTiming(target.x, timing, upward ? undefined : done);
        y.value = withTiming(target.y, timing, upward ? done : undefined);
        rotate.value = withTiming(target.rotate, timing);
        if (fromRest) {
          restHint.value = withTiming(1, { duration: swipeDeckBehavior.flyHintIn.duration, easing: Easing.bezier(...easing[swipeDeckBehavior.flyHintIn.easing]) });
        }
      }
      return () => { for (const value of [x, y, rotate, fade, restHint]) cancelAnimation(value); };
    }
    if (!active) { restMotion(motion); return; }
    if (before === null || before === role) return;
    if (role === "behind") {
      // An undo put another card on top: this one may have been under the finger.
      restMotion(motion);
    } else if (before === "leaving") {
      // Refused, or undone in flight: back to the centre from wherever it got to.
      cancelAnimation(scale);
      for (const value of [flying, restHint, axisCode]) value.value = 0;
      for (const value of [scale, fade]) value.value = 1;
      x.value = reduced ? 0 : withSpring(0, settleSpring);
      y.value = reduced ? 0 : withSpring(0, settleSpring);
    } else {
      // From the size it had behind the committed card. Without a commit (the product changed the list) it is just there.
      const stood = leaving ? swipeDeckNextScale(leaving.from.x, leaving.from.y, width) : 1;
      if (stood < 1 && !reduced) {
        scale.value = stood;
        scale.value = withTiming(1, { duration: swipeDeckBehavior.promote.duration, easing: Easing.bezier(...easing[swipeDeckBehavior.promote.easing]) });
      } else {
        scale.value = 1;
      }
    }
    return;
  }, [role, leaving?.nonce, active]);

  // The callbacks are chained straight onto `Gesture.Pan()`: the worklets Babel plugin turns gesture callbacks into UI
  // thread worklets only in a chain that starts at a `Gesture.*()` call. Until 2026-12-13 they were chained onto a
  // reassigned `pan` variable, so they stayed plain JS functions and Gesture Handler ran the whole drag on the JS thread
  // (its "None of the callbacks in the gesture are worklets" path), against this file's and the contract's design; found
  // while chasing the Utilverse device report that the quiz deck did not follow the finger. The configuration follows
  // the callbacks, as SwipeActions does.
  // A committed card keeps its detector, so a finger still on it must not move it: every callback stops at `flying`.
  const pan = Gesture.Pan()
    .onStart(() => {
      if (flying.value) return;
      // A card caught while springing back continues from where it is. The y offset toward a direction without an
      // action is stored resisted; undo the resistance so the drag resumes under the finger.
      cancelAnimation(x);
      cancelAnimation(y);
      startX.value = x.value;
      startY.value = y.value < 0 && up ? y.value : y.value / swipeDeckBehavior.edgeResistance;
      axisCode.value = 0;
    })
    .onUpdate((event) => {
      if (flying.value) return;
      const dx = startX.value + event.translationX;
      const dy = startY.value + event.translationY;
      if (axisCode.value === 0) {
        const locked = lockSwipeDeckAxis(dx, dy);
        axisCode.value = locked === "x" ? 1 : locked === "y" ? 2 : 0;
      }
      const offset = resolveSwipeDeckOffset(axisOf(axisCode.value), dx, dy, up);
      x.value = offset.x;
      y.value = offset.y;
      const hint = swipeDeckHint(axisOf(axisCode.value), offset.x, offset.y, width, up);
      const code = hint?.armed ? directionCodes.indexOf(hint.direction) : 0;
      if (code !== armedCode.value) {
        armedCode.value = code;
        scheduleOnRN(setArmed, code);
      }
    })
    .onEnd((event, success) => {
      // However the drag ends no button stays armed, including one that armed just as a button press took the card.
      if (armedCode.value !== 0) {
        armedCode.value = 0;
        scheduleOnRN(setArmed, 0);
      }
      if (flying.value) return;
      // Gesture Handler reports px/s; the contract's thresholds are px/ms. A cancelled drag (the card left the top, the
      // deck was disabled) was not let go by the person, so it never commits.
      const direction = success ? resolveSwipeDeckRelease({
        axis: axisOf(axisCode.value), dx: x.value, dy: y.value, vx: event.velocityX / 1000, vy: event.velocityY / 1000, width, up,
      }) : null;
      if (direction) {
        scheduleOnRN(onSwipe, itemKey, direction, x.value, y.value);
        return;
      }
      x.value = withSpring(0, { ...settleSpring, velocity: event.velocityX });
      y.value = withSpring(0, { ...settleSpring, velocity: event.velocityY });
    })
    .enabled(isTop && draggable)
    .maxPointers(1);
  // Without an up action the deck yields vertical drags to a scroll view around it.
  if (up) pan.minDistance(swipeDeckBehavior.axisLockPx);
  else pan.activeOffsetX([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]).failOffsetY([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]);

  // One style for every role: Reanimated swaps a changed style function in after the commit, and until then the previous
  // one still runs, so it must draw the card in the same place and at nearly the same size.
  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateX: x.value }, { translateY: y.value },
      { rotate: `${flying.value ? rotate.value : swipeDeckTilt(x.value, width)}deg` },
      { scale: frontX && frontY ? swipeDeckNextScale(frontX.value, frontY.value, width) : scale.value },
    ],
  }));
  const card = swipeDeckRecipe.card;
  const hints: readonly SwipeDeckDirection[] = isTop ? ["left", "right", ...(up ? ["up"] as const : [])]
    : role === "leaving" && leaving && !reduced ? [leaving.direction] : [];
  return (
    <GestureDetector gesture={pan}>
      {/* The view outlives its role, so what a role hides or names is set both ways. */}
      <Animated.View
        collapsable={false}
        pointerEvents={isTop ? "auto" : "none"}
        accessible={isTop}
        accessibilityElementsHidden={!isTop}
        importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
        accessibilityLabel={isTop ? name : undefined}
        accessibilityActions={isTop ? accessibilityActions : []}
        onAccessibilityAction={isTop ? onAccessibilityAction : undefined}
        style={[fill, style]}
      >
        <Surface tone={card.tone} radius={card.radius} bordered elevation="none" padding="none" layoutStyle={{ flex: 1 }}>{children}</Surface>
        {hints.map((direction) => (
          <DeckHint key={direction} direction={direction} action={actions[direction]!} motion={motion} leaving={!isTop}
            width={width} up={up} palette={palette} />
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

type HintProps = Readonly<{
  direction: SwipeDeckDirection; action: SwipeDeckAction; motion: CardMotion; leaving: boolean; width: number; up: boolean; palette: Palette;
}>;

/**
 * The direction's flat pill (Tag size, no tilted stamp border) in the corner away from the drag: dragging right shows
 * it top-left, left top-right, up at the bottom centre. Its opacity is the hint progress; on a card leaving from rest,
 * at least `restHint`.
 */
function DeckHint({ direction, action, motion, leaving, width, up, palette }: HintProps) {
  const { x, y, axisCode, restHint } = motion;
  const style = useAnimatedStyle(() => {
    const hint = swipeDeckHint(axisOf(axisCode.value), x.value, y.value, width, up);
    const progress = hint?.direction === direction ? hint.progress : 0;
    return { opacity: leaving ? Math.max(progress, restHint.value) : progress };
  });
  return (
    <Animated.View testID={leaving ? "hjm-swipe-deck-leaving-hint" : undefined} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: "absolute", ...hintPlace(direction) }, style]}>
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

function HintPill({ action, palette }: Readonly<{ action: SwipeDeckAction; palette: Palette }>) {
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
