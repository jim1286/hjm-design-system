// SwipeActions without react-native-reanimated and react-native-worklets: the same props, look and decisions as
// ./swipe-actions, drawn with React Native's own Animated and Gesture Handler's callbacks on the JS thread.
//
// Why a second renderer: a host that runs untrusted code (Utilverse's isolated mini-app runtime, 2026-12-25) cannot carry
// react-native-worklets, which lets any code of that runtime run on the app's main thread without a limit. Every other
// app uses ./swipe-actions, whose drag stays on the UI thread. Here a drag moves only when this JS thread answers: while
// it is busy the row stands still, then catches up with the finger. Opening, closing and settling are native once started.
//
// Its own export name, because HJM's component map allows one source per public name; the host that chose this renderer
// hands it out as SwipeActions.
//
// The plain React parts (open row, pending action, measuring, accessibility) are those of ./swipe-actions; change both.
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { Animated, AppState, Easing, PixelRatio, Pressable, StyleSheet, View, type AccessibilityActionEvent, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Ellipsis from "lucide-react-native/icons/ellipsis";
import { resolveColorReference, type ColorReferencePalette } from "@hjmds/design-contracts/color-references";
import { easing, glyph, opacity as opacityToken } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import {
  resolveSwipeActionsOffset,
  resolveSwipeActionsRelease,
  resolveSwipeActionsTileTone,
  resolveSwipeActionsTileWidths,
  swipeActionsBehavior,
  swipeActionsRecipe,
  swipeActionsReveal,
  validateActions,
  type RowAction,
  type SwipeActionsRowSurface,
} from "@hjmds/design-contracts/components/swipe-actions";
import { IconButton } from "./actions.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { SheetScrollOwnershipContext } from "./internal/sheet-body-scroll.js";
import { useScreenReader } from "./internal/use-screen-reader.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useHaptics } from "./internal/haptics.js";
// A type only, so nothing of the Reanimated renderer is loaded: the two take the same props by construction.
import type { SwipeActionsProps } from "./swipe-actions.js";

export type { SwipeActionsProps, SwipeActionsRowSurface };

type Reveal = Readonly<{ opacity: Animated.AnimatedInterpolation<number>; scale: Animated.AnimatedInterpolation<number> }>;

/** See the file header and ./swipe-actions: a row whose end edge is dragged in to reveal its action tiles. */
export function SwipeActionsCore(props: SwipeActionsProps) {
  validateActions(props.actions);
  const theme = useHjmNativeTheme();
  const { palette, environment } = theme;
  const reduced = environment.reducedMotion;
  // Where the row cannot be dragged (reduced motion) or a drag cannot be found (a screen reader), the button stays.
  const screenReader = useScreenReader();
  const moreShown = props.moreButton !== "assistive" || reduced || screenReader;
  const rtl = environment.direction === "rtl";
  const sign = rtl ? -1 : 1;
  const active = props.active ?? true;
  const rowSurface = props.rowSurface ?? swipeActionsRecipe.defaults.rowSurface;
  const ownership = useContext(SheetScrollOwnershipContext);
  const open = props.openRowId === props.rowId;

  const pending = useRef(false);
  const generation = useMemo(() => ({}), [props.rowId]);
  const activeGeneration = useRef<object | null>(generation);
  const latest = useRef(props); latest.current = props;
  useLayoutEffect(() => {
    activeGeneration.current = generation;
    pending.current = false;
    const rowId = latest.current.rowId;
    return () => {
      activeGeneration.current = null;
      // The row left while its own action was pending: release the list's open row now, if it still names this row
      // (./swipe-actions has the whole story).
      if (pending.current && latest.current.openRowId === rowId) latest.current.onOpenRowChange(null);
    };
  }, [generation]);

  const [rowWidth, setRowWidth] = useState(0);
  const [labelWidths, setLabelWidths] = useState<Readonly<Record<string, number>>>({});
  const measured = props.actions.every(action => labelWidths[action.id] !== undefined);
  const tileWidths = measured && rowWidth > 0 ? resolveSwipeActionsTileWidths(props.actions.map(action => labelWidths[action.id]!), rowWidth) : null;
  const panelWidth = tileWidths ? tileWidths.reduce((sum, width) => sum + width, 0) : 0;

  // Offset in LTR terms (open is negative). Native from the start: a value one animation made native can only be drawn
  // through native props, and nothing here is animated from JS. One value per rowId, so a recycled view starts closed and
  // the late native report of the earlier row's stopped animation cannot move the new row.
  const offset = useMemo(() => new Animated.Value(0, { useNativeDriver: true }), [props.rowId]);
  // The position as this thread knows it: set by its own moves, reported by native while an animation runs.
  const shown = useRef(0);
  const start = useRef(0);
  const armed = useRef(false);
  // The side of the threshold last felt. Seeded where the drag starts, so grabbing an open row plays nothing.
  const felt = useRef(false);
  const haptics = useHaptics();
  // Where the last animation was sent, so a controlled `openRowId` echo of a drag release does not retime it.
  const settlingTo = useRef(0);
  const following = useRef<string | null>(null);
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  const halt = useCallback(() => {
    offset.stopAnimation();
    // Followed only while an animation runs: a report that arrives after the finger took the row over would put an older
    // position back, and a list at rest needs no native subscription per row.
    if (following.current !== null) offset.removeListener(following.current);
    following.current = null;
  }, [offset]);
  const play = useCallback((animation: Animated.CompositeAnimation, target: number) => {
    halt();
    following.current = offset.addListener(({ value }) => { shown.current = value; });
    animation.start(({ finished }) => {
      if (!finished) return; // Stopped by `halt`, which also stopped following.
      halt();
      shown.current = target;
    });
  }, [halt, offset]);

  const animateTo = useCallback((target: number) => {
    settlingTo.current = target;
    if (reduced) {
      halt();
      shown.current = target;
      offset.setValue(target);
      // Native is there already, but React Native measures presses in the layout React last committed, and only the end
      // of an animation refreshes that.
      redraw();
      return;
    }
    const motion = target === 0 ? swipeActionsBehavior.close : swipeActionsBehavior.open;
    const [x1, y1, x2, y2] = easing[motion.easing];
    play(Animated.timing(offset, { toValue: target, duration: motion.duration, easing: Easing.bezier(x1, y1, x2, y2), useNativeDriver: true }), target);
  }, [halt, offset, play, reduced]);

  // Before the effect below, which reads `settlingTo`: another row in this view starts closed (its offset is new).
  useLayoutEffect(() => {
    pending.current = false;
    armed.current = false;
    // A new offset is at 0 already; one whose effects ran again (a tree shown after being hidden) may not be.
    if (shown.current !== 0) offset.setValue(0);
    shown.current = 0;
    start.current = 0;
    settlingTo.current = 0;
    return halt;
  }, [halt, offset]);
  // The controlled open row drives the position: another row opening closes this one; the more button opens it.
  useEffect(() => {
    const target = open && active && panelWidth > 0 ? -panelWidth : 0;
    if (settlingTo.current !== target) animateTo(target);
  }, [open, active, panelWidth, animateTo]);
  useEffect(() => {
    if (active || !open) return;
    latest.current.onOpenRowChange(null);
  }, [active, open]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") return;
      animateTo(0);
      if (latest.current.openRowId === latest.current.rowId) latest.current.onOpenRowChange(null);
    });
    return () => subscription.remove();
  }, [animateTo]);

  const release = (opened: boolean) => {
    const current = latest.current;
    settlingTo.current = opened ? -panelWidth : 0;
    const isOpen = current.openRowId === current.rowId;
    if (opened && !isOpen) current.onOpenRowChange(current.rowId);
    if (!opened && isOpen) current.onOpenRowChange(null);
  };
  const arm = (value: boolean) => {
    if (armed.current === value) return;
    armed.current = value;
    latest.current.onArmedChange?.(value);
  };

  async function run(action: RowAction) {
    if (props.busy || pending.current || action.disabled) return;
    pending.current = true;
    try { await props.onAction(action.id); }
    // A failure belongs to the press, not to the row: the product may have removed the row before the server refused.
    catch (error) { props.onError(error); }
    finally {
      // Recycled rows must not let an earlier request close or unlock their new action.
      if (activeGeneration.current === generation) {
        pending.current = false;
        animateTo(0);
        // Only close this row. Another row may have been opened while the action was pending.
        if (latest.current.openRowId === latest.current.rowId) latest.current.onOpenRowChange(null);
      }
    }
  }

  const draggable = !reduced && active && !props.busy && panelWidth > 0;
  const threshold = swipeActionsBehavior.activeOffsetPx;
  // A render during a drag builds a new gesture whose handlers finish this one, so the drag's state is in refs.
  const pan = Gesture.Pan()
    // Without it Gesture Handler sends the events to Reanimated: the worklets Babel plugin marks these callbacks too.
    .runOnJS(true)
    .enabled(draggable)
    .maxPointers(1)
    // A vertical move past the same distance fails first, so the list around the row keeps its scroll. Decided natively,
    // whatever this thread does.
    .activeOffsetX([-threshold, threshold])
    .failOffsetY([-threshold, threshold])
    .onStart(() => {
      halt();
      start.current = shown.current;
      felt.current = swipeActionsReveal(shown.current, panelWidth).armed;
      // Inside a Sheet the row owns this finger: the sheet body must not drag down with it.
      ownership?.keepScroll();
    })
    .onUpdate((event) => {
      const next = resolveSwipeActionsOffset(start.current, sign * event.translationX, panelWidth);
      halt(); // The open row may have changed during the drag and sent this row on its way; the finger wins.
      shown.current = next;
      // On whole pixels, where layout puts the edge of ./swipe-actions.
      offset.setValue(PixelRatio.roundToNearestPixel(next));
      const isArmed = swipeActionsReveal(next, panelWidth).armed;
      if (isArmed !== felt.current) { felt.current = isArmed; haptics("selection"); }
      arm(isArmed);
    })
    .onEnd((event) => {
      const opened = resolveSwipeActionsRelease(shown.current, panelWidth) === "open";
      const target = opened ? -panelWidth : 0;
      const speed = sign * event.velocityX;
      // The speed only carries into the settle; it never decides. One that points away from the target is dropped, as
      // Reanimated does with `overshootClamping`; core Animated would first run away from the target with it.
      const velocity = speed * (target - shown.current) > 0 ? speed : 0;
      play(Animated.spring(offset, { toValue: target, ...swipeActionsBehavior.settle, overshootClamping: true, velocity, useNativeDriver: true }), target);
      arm(false);
      release(opened);
    });

  // ./swipe-actions moves the row's end edge in with a margin. The native driver takes no layout property, and a margin
  // set from JS would lay the row out again each frame, so the same picture is made of two transforms: the row moves
  // toward its start (the root clips what leaves) and its content moves back by as much, which keeps the content in
  // place and hides its end under the edge.
  const [shift, unshift] = useMemo(() => {
    const mirrored = Animated.multiply(offset, -1);
    return rtl ? [mirrored, offset] as const : [offset, mirrored] as const;
  }, [offset, rtl]);
  // swipeActionsReveal as a native mapping of the offset: linear up to the open threshold, then constant.
  const reveal = useMemo<Reveal | null>(() => {
    if (!(panelWidth > 0)) return null;
    const inputRange = [-panelWidth * swipeActionsBehavior.openRatio, 0];
    return {
      opacity: offset.interpolate<number>({ inputRange, outputRange: [1, 0], extrapolate: "clamp" }),
      scale: offset.interpolate<number>({ inputRange, outputRange: [1, swipeActionsBehavior.revealScale], extrapolate: "clamp" }),
    };
  }, [offset, panelWidth]);
  const [moreWidth, setMoreWidth] = useState(0);
  const contentWidth = rowWidth > 0 && (moreWidth > 0 || !moreShown) ? rowWidth - (moreShown ? moreWidth : 0) : null;
  const toggle = () => {
    if (open) { animateTo(0); props.onOpenRowChange(null); return; }
    if (panelWidth > 0) animateTo(-panelWidth);
    props.onOpenRowChange(props.rowId);
  };
  const accessibilityActions = props.actions.filter(action => !action.disabled).map(action => ({ name: action.id, label: action.label }));
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const action = props.actions.find(candidate => candidate.id === event.nativeEvent.actionName);
    if (action) void run(action);
  };
  const measureRow = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setRowWidth(previous => (previous === width ? previous : width));
  };
  const measureLabel = (id: string) => (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setLabelWidths(previous => (previous[id] === width ? previous : { ...previous, [id]: width }));
  };
  const surface = resolveColorReference(swipeActionsRecipe.rowSurfaces[rowSurface], palette);
  const tilesShown = open && !props.busy;
  const moreGlyph = glyph[iconButtonRecipe.sizes[swipeActionsRecipe.more.size].glyph];

  return <View accessibilityLabel={props.label} onLayout={measureRow} style={{ overflow: "hidden" }}>
    {/* Label widths for the tile sizes, each at most the row width; never seen or read (the root clips it). */}
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", top: 0, left: 0, right: 0, opacity: 0, alignItems: "flex-start" }}>
      {props.actions.map(action => <View key={action.id} onLayout={measureLabel(action.id)}>
        <Text variant={swipeActionsRecipe.tile.textVariant} numberOfLines={1}>{action.label}</Text>
      </View>)}
    </View>
    {tileWidths && reveal ? (
      // Behind the row at its end edge (left in RTL); the tiles fill the row height. Closed tiles are out of focus and
      // hit testing even while a drag shows them.
      <View
        accessibilityElementsHidden={!tilesShown}
        importantForAccessibility={tilesShown ? "auto" : "no-hide-descendants"}
        pointerEvents={tilesShown ? "auto" : "none"}
        style={{ position: "absolute", top: 0, bottom: 0, ...(rtl ? { left: 0 } : { right: 0 }), width: panelWidth, flexDirection: "row", direction: environment.direction }}
      >
        {props.actions.map((action, index) => (
          <Tile key={action.id} action={action} width={tileWidths[index]!} reveal={reveal} busy={props.busy === true}
            palette={palette} reduced={reduced} onPress={() => void run(action)} />
        ))}
      </View>
    ) : null}
    <GestureDetector gesture={pan}>
      <Animated.View style={{ backgroundColor: surface, flexDirection: "row", alignItems: "center", direction: environment.direction, transform: [{ translateX: shift }] }}>
        <View style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
          <Animated.View style={{ ...(contentWidth === null ? {} : { width: contentWidth }), transform: [{ translateX: unshift }] }}>{props.children}</Animated.View>
        </View>
        {moreShown ? <View onLayout={(event) => { const width = event.nativeEvent.layout.width; setMoreWidth(previous => (previous === width ? previous : width)); }}>
        <IconButton
          label={props.actionsLabel}
          tone={swipeActionsRecipe.more.tone}
          size={swipeActionsRecipe.more.size}
          accessibilityState={{ expanded: open }}
          accessibilityActions={props.busy ? [] : accessibilityActions}
          onAccessibilityAction={onAccessibilityAction}
          onPress={toggle}
        >
          <LucideGlyph icon={Ellipsis} size={moreGlyph} color={resolveColorReference(iconButtonRecipe.tones[swipeActionsRecipe.more.tone].content, palette)} />
        </IconButton>
        </View> : null}
      </Animated.View>
    </GestureDetector>
  </View>;
}

type TileProps = Readonly<{
  action: RowAction; width: number; reveal: Reveal; busy: boolean;
  palette: ColorReferencePalette; reduced: boolean; onPress(): void;
}>;

/** One flat action tile: the row height, its label on one line, the pressed layer at once and faded on release. */
function Tile({ action, width, reveal, busy, palette, reduced, onPress }: TileProps) {
  const overlay = useRef(new Animated.Value(0)).current;
  const tone = resolveSwipeActionsTileTone(action.intent);
  const disabled = busy || action.disabled === true;
  const fade = () => {
    if (reduced) { overlay.setValue(0); return; }
    Animated.timing(overlay, { toValue: 0, duration: swipeActionsRecipe.pressed.fadeDuration, easing: Easing.bezier(...easing.standard), useNativeDriver: true }).start();
  };
  const content = resolveColorReference(tone.content, palette);
  return <Animated.View style={{ width, alignSelf: "stretch", opacity: reveal.opacity, transform: [{ scale: reveal.scale }] }}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action.label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => { overlay.stopAnimation(); overlay.setValue(1); }}
      onPressOut={fade}
      style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: swipeActionsRecipe.tile.paddingHorizontal,
        backgroundColor: resolveColorReference(tone.background, palette), opacity: disabled ? opacityToken.disabled : 1 }}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: resolveColorReference(swipeActionsRecipe.pressed.overlay, palette), opacity: overlay }]} />
      <Text variant={swipeActionsRecipe.tile.textVariant} numberOfLines={1} color={content} align="center">{action.label}</Text>
    </Pressable>
  </Animated.View>;
}
