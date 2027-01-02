// SortableCollection without react-native-sortables, which needs react-native-reanimated and react-native-worklets: the
// same props, look and decisions as ./sortable, drawn with React Native's own Animated and Gesture Handler's callbacks
// on the JS thread. Why a second renderer, and why its own export name: ./swipe-actions-core.
//
// Whether a press becomes a drag is decided natively; a drag then moves only when this JS thread answers. While it is
// busy the row stands still, then every position the finger passed is worked through in order, so the row is dropped
// where it would have been. The lift and the neighbours moving aside are native once started.
//
// The plain React parts (commit, labels, row layout, accessibility) are those of ./sortable; change both.
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import GripVertical from "lucide-react-native/icons/grip-vertical";
import { control, glyph } from "@hjmds/design-contracts/foundations";
import { reorderIntent, validateItems, type ReorderIntent, type SortableItem } from "@hjmds/design-contracts/components/interaction-adapters";
import { sortableRecipe } from "@hjmds/design-contracts/components/sortable";
import { IconButton } from "./actions.js";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";
import { useHaptics } from "./internal/haptics.js";
// A type only, so nothing of react-native-sortables is loaded: the two take the same props by construction.
import type { SortableCollectionProps } from "./sortable.js";

export type { SortableCollectionProps };

/** The shared reorder recipe, and for the rest react-native-sortables 1.11's own defaults, which ./sortable keeps. */
const engine = {
  /** Held this long, within `slop` of where it went down, a press picks the row up; an earlier move stays the list's scroll. */
  holdMs: 200,
  slop: 5,
  /** A row that is picked up but not moved this far from where the finger went down is put back, and nothing is reported. */
  dragDistance: 5,
  /** How far past the middle a row must go to change places, at most half the row it passes. */
  swapSlack: 5,
  liftMs: sortableRecipe.pickUp,
  settleMs: sortableRecipe.drop,
  shiftMs: sortableRecipe.shift,
  easing: Easing.inOut(Easing.quad),
  liftedScale: sortableRecipe.liftedScale,
  othersOpacity: sortableRecipe.othersOpacity,
  shadow: { color: "black", opacity: 0.2, radius: 5 },
  /** Above what follows the list while a row is dragged over it. */
  layer: 2,
} as const;

/**
 * Where a row held with its middle at `y` belongs. `tops` are the tops of the other rows without it, and the end of the
 * last one. This is the library's own search (its GridLayoutProvider/updates/common.ts for one column) step for step:
 * where a row changes places depends on the heights around it and on the place it holds now, so another rule would drop
 * it elsewhere for the same finger.
 */
function resolvePlace(tops: readonly number[], from: number, size: number, y: number): number {
  const sizeAt = (index: number) => (tops[index] === undefined || tops[index + 1] === undefined ? null : tops[index + 1]! - tops[index]!);
  const slack = (passed: number | null) => (passed ? Math.min(engine.swapSlack, passed / 2) : engine.swapSlack);
  const end = tops[tops.length - 1]! + size;
  let place = from;

  let current = size;
  for (;;) {
    const before = sizeAt(place - 1);
    if (!before) break;
    const bound = ((tops[place - 1] ?? 0) + (tops[place] ?? 0) + current) / 2 - slack(before);
    current = before;
    if (!(bound > 0 && y < bound)) break;
    place -= 1;
  }
  current = size;
  for (;;) {
    const next = tops[place + 1];
    if (!next) break;
    const after = sizeAt(place + 1);
    const bound = ((tops[place] ?? 0) + current + next) / 2 + slack(after);
    if (after) current = after;
    if (!(bound < end && y > bound)) break;
    place += 1;
  }
  return Math.max(0, Math.min(place, tops.length - 1));
}

type Finger = Readonly<{ x: number; y: number; absoluteX: number; absoluteY: number }>;
type Size = Readonly<{ width: number; height: number }>;
type DragHost = Readonly<{
  /** The finger picked the row up or carried it into another place: something to feel. */
  feel(): void;
  /** The row has really moved: from here on the drag ends in `drop` or is abandoned. */
  move(id: string): void;
  drop(id: string, to: number): void;
}>;
type RowMotion = ReturnType<typeof createRowMotion>;
type RowDrag = ReturnType<typeof createRowDrag>;

// Native from the start: a value one animation made native can only be drawn through native props, and nothing here is
// animated from JS.
const nativeValue = () => new Animated.Value(0, { useNativeDriver: true });

type Difference = ReturnType<typeof Animated.subtract>;
function createRowMotion(lift: Animated.Value, dragX: Difference, dragY: Difference) {
  /** 1 on the picked up row. Which row that is changes by value, not by style, so no row changes its animated nodes. */
  const picked = nativeValue();
  /** How far a neighbour stands from its place in the layout. */
  const shift = nativeValue();
  const raised = Animated.multiply(picked, lift);
  return {
    picked, shift, target: 0,
    style: {
      opacity: Animated.subtract(lift, picked).interpolate<number>({ inputRange: [0, 1], outputRange: [1, engine.othersOpacity], extrapolate: "clamp" }),
      transform: [
        { translateX: Animated.multiply(picked, dragX) },
        { translateY: Animated.add(shift, Animated.multiply(picked, dragY)) },
        { scale: raised.interpolate<number>({ inputRange: [0, 1], outputRange: [1, engine.liftedScale] }) },
      ],
      // iOS only, as in the library: Android draws no shadow from these.
      ...(Platform.OS === "ios" ? {
        shadowColor: engine.shadow.color, shadowOffset: { width: 0, height: 0 }, shadowRadius: engine.shadow.radius,
        shadowOpacity: raised.interpolate<number>({ inputRange: [0, 1], outputRange: [0, engine.shadow.opacity] }),
      } : {}),
    },
  };
}

/**
 * One mounted list's drag. The rows stay where layout puts them and only transforms move them, so React renders nothing
 * while a row is dragged and rows of any height, or one that grows meanwhile, are measured by layout itself.
 */
function createRowDrag(ids: readonly string[]) {
  const lift = nativeValue();
  const fingerX = nativeValue(), fingerY = nativeValue();
  // The handle's centre comes under the finger as the row lifts; until then the finger holds it where it touched it.
  const snapX = nativeValue(), snapY = nativeValue();
  const dragX = Animated.subtract(fingerX, Animated.multiply(lift, snapX));
  const dragY = Animated.subtract(fingerY, Animated.multiply(lift, snapY));
  const rows = new Map<string, RowMotion>(ids.map(id => [id, createRowMotion(lift, dragX, dragY)]));
  const heights = new Map<string, number>();
  const handles = new Map<string, Size>();

  let host: DragHost | null = null;
  let order = [...ids];
  let down: { id: string; finger: Finger } | null = null;
  let drag: { id: string; from: Finger; middle: number; top: number; liftedAt: number; moved: boolean; dy: number; tops: number[] } | null = null;
  // After a drop the list waits to be drawn anew from the host's items; a touch until then belongs to the old order.
  let dropped = false;
  let picked: RowMotion | null = null;

  const heightOf = (id: string) => heights.get(id) ?? 0;
  const topOf = (id: string) => {
    let top = 0;
    for (const other of ids) { if (other === id) break; top += heightOf(other); }
    return top;
  };
  const topsWithout = (id: string) => {
    const tops = [0];
    for (const other of order) if (other !== id) tops.push(tops[tops.length - 1]! + heightOf(other));
    return tops;
  };
  /** Sends every neighbour to its place in the current order. */
  const slide = (dragged: string) => {
    const layoutTops = new Map<string, number>();
    let top = 0;
    for (const id of ids) { layoutTops.set(id, top); top += heightOf(id); }
    top = 0;
    for (const id of order) {
      const row = rows.get(id)!;
      const target = top - layoutTops.get(id)!;
      top += heightOf(id);
      if (id === dragged || row.target === target) continue;
      row.target = target;
      Animated.timing(row.shift, { toValue: target, duration: engine.shiftMs, easing: engine.easing, useNativeDriver: true }).start();
    }
  };
  const place = (): boolean => {
    if (!drag) return false;
    const { id } = drag;
    const at = order.indexOf(id);
    const to = resolvePlace(drag.tops, at, heightOf(id), drag.middle + drag.dy);
    if (to === at) return false;
    order.splice(at, 1);
    order.splice(to, 0, id);
    slide(id);
    return true;
  };
  // Layout moves the row along when one above it changes its height; the finger has not moved.
  const follow = () => { if (drag) fingerY.setValue(drag.dy + drag.top - topOf(drag.id)); };

  const drive = {
    row: (id: string) => rows.get(id)!,
    setHost(next: DragHost) { host = next; },
    measureHandle(id: string, size: Size) { handles.set(id, size); },
    measureRow(id: string, height: number) {
      const previous = heights.get(id);
      // Rounding of a layout is not a new height.
      if (previous !== undefined && Math.abs(previous - height) < 1) return;
      heights.set(id, height);
      if (!drag) return;
      drag.tops = topsWithout(drag.id);
      if (drag.moved) {
        follow();
        if (id === drag.id) place();
        slide(drag.id);
      }
    },
    touch(id: string, finger: Finger) { down = { id, finger }; },
    pickUp(id: string, finger: Finger) {
      const handle = handles.get(id);
      if (drag || dropped || !handle || ids.some(other => !heights.has(other))) return;
      // From where the finger went down, like the distance that makes it a drag.
      const from = down?.id === id ? down.finger : finger;
      const top = topOf(id);
      const touchY = from.y - handle.height / 2;
      // The handle is centred in its row, so this is where the row's middle comes once the handle is under the finger.
      drag = { id, from, middle: top + heightOf(id) / 2 + touchY, top, liftedAt: Date.now(), moved: false, dy: 0, tops: topsWithout(id) };
      lift.setValue(0); // A row put back a moment ago may still be settling.
      picked?.picked.setValue(0);
      picked = rows.get(id)!;
      picked.picked.setValue(1);
      fingerX.setValue(0);
      fingerY.setValue(0);
      snapX.setValue(handle.width / 2 - from.x);
      snapY.setValue(-touchY);
      Animated.timing(lift, { toValue: 1, duration: engine.liftMs, easing: engine.easing, useNativeDriver: true }).start();
      host?.feel();
    },
    move(id: string, finger: Finger): void {
      if (drag?.id !== id) return;
      const dx = finger.absoluteX - drag.from.absoluteX, dy = finger.absoluteY - drag.from.absoluteY;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < engine.dragDistance) return;
        drag.moved = true;
        host?.move(id);
      }
      drag.dy = dy;
      fingerX.setValue(dx);
      follow();
      if (place()) host?.feel();
    },
    /** The finger left or the system took the touch: the library drops the row where it is in both cases. */
    release(id: string, finger: Finger | null): void {
      if (down?.id === id) down = null;
      if (drag?.id !== id) return;
      if (finger && drag.moved) drive.move(id, finger);
      const { moved, liftedAt } = drag;
      drag = null;
      if (moved) {
        dropped = true;
        host?.drop(id, order.indexOf(id));
        return;
      }
      const lifted = engine.easing(Math.min(1, (Date.now() - liftedAt) / engine.liftMs));
      Animated.timing(lift, { toValue: 0, duration: lifted * engine.settleMs, easing: engine.easing, useNativeDriver: true }).start();
    },
    /**
     * Ends a running drag without a drop and says how far it had come; what the gesture still sends is ignored. The rows
     * stay where they are: the list has to be drawn anew. Setting the values back would not do: an animation it stops
     * reports where it stood after that, and React Native then draws the rows there for good.
     */
    abandon(): "lifted" | "moved" | null {
      down = null;
      if (!drag) return null;
      const { moved } = drag;
      drag = null;
      return moved ? "moved" : "lifted";
    },
  };
  return drive;
}

/** See the file header and ./sortable: a list a person puts in order by its handles, move buttons or screen reader. */
export function SortableCollectionCore(props: SortableCollectionProps) {
  validateItems(props.items);
  if (!props.label.trim()) throw new TypeError("SortableCollection needs a label");
  const { environment } = useHjmNativeTheme();
  const latest = useRef(props); latest.current = props;
  const [session, setSession] = useState(0);
  const handleOnly = props.presentation === "handle";
  const dragAvailable = !environment.reducedMotion;
  const signature = JSON.stringify(props.items);
  const redraw = useCallback(() => setSession(value => value + 1), []);
  const commit = useCallback((id: string, to: number, source: ReorderIntent["source"]) => {
    const { items, labels, disabled, active, onCommit } = latest.current;
    const blocked = disabled || active === false;
    // A row dropped in the moment the list was turned off still has to go back to its place.
    if (blocked && source !== "drag") return;
    const intent = blocked ? null : reorderIntent(items, id, to, source);
    // Drawn anew in the host's order: the dragged order goes even when the controlled host rejects a move. Asked for
    // before the host is told, as a dropped list takes no touch until then and the host's callback may throw.
    redraw();
    if (intent) {
      onCommit(intent);
      AccessibilityInfo.announceForAccessibility(labels.position(items[intent.fromIndex]!, to + 1, items.length));
    }
  }, [redraw]);
  const cancel = useCallback(() => latest.current.onCancel?.(), []);
  return <View accessibilityLabel={props.label}>
    <Rows key={`${signature}:${session}:${props.active !== false}`} items={props.items} labels={props.labels} renderItem={props.renderItem}
      disabled={props.disabled === true} sortable={!props.disabled && props.active !== false && dragAvailable}
      handleOnly={handleOnly} showMoveButtons={!handleOnly || !dragAvailable} onMove={commit} onCancel={cancel} onRedraw={redraw} />
  </View>;
}

type ListProps = Readonly<{
  labels: SortableCollectionProps["labels"]; renderItem: SortableCollectionProps["renderItem"];
  disabled: boolean; sortable: boolean; handleOnly: boolean; showMoveButtons: boolean;
  onMove(id: string, to: number, source: ReorderIntent["source"]): void;
}>;

/** One order of the items, from when it is drawn until the next one. New items end a running drag by taking its place. */
function Rows({ items, onCancel, onRedraw, ...list }: ListProps & Readonly<{ items: readonly SortableItem[]; onCancel(): void; onRedraw(): void }>) {
  const { sortable, onMove } = list;
  const [dragged, setDragged] = useState<string | null>(null);
  const [drag] = useState(() => createRowDrag(items.map(item => item.id)));
  const haptics = useHaptics();
  useLayoutEffect(() => { drag.setHost({ feel: () => haptics("selection"), move: setDragged, drop: (id, to) => onMove(id, to, "drag") }); }, [drag, haptics, onMove]);
  useLayoutEffect(() => () => { if (drag.abandon() === "moved") onCancel(); }, [drag, onCancel]);
  const putBack = useCallback(() => {
    const ended = drag.abandon();
    if (ended) onRedraw();
    if (ended === "moved") onCancel();
  }, [drag, onCancel, onRedraw]);
  // Turned off under the finger: Gesture Handler may not report the end of a gesture it was told to disable.
  useLayoutEffect(() => { if (!sortable) putBack(); }, [putBack, sortable]);
  useLayoutEffect(() => {
    const subscription = AppState.addEventListener("change", state => { if (state !== "active") putBack(); });
    return () => subscription.remove();
  }, [putBack]);
  return <View style={{ zIndex: dragged === null ? 0 : engine.layer }}>
    {items.map((item, index) => (
      // The order of drawing is on a view of its own: setting it must not draw the moving view again, with the values this
      // thread last knew. It changes only once the row has moved, as in the library.
      <View key={item.id} collapsable={false} style={{ zIndex: dragged === item.id ? 1 : 0 }}>
        <Row drag={drag} item={item} index={index} total={items.length} {...list} />
      </View>
    ))}
  </View>;
}

const Row = memo(function Row({ drag, item, index, total, labels, renderItem, disabled, sortable, handleOnly, showMoveButtons, onMove }:
  ListProps & Readonly<{ drag: RowDrag; item: SortableItem; index: number; total: number }>) {
  const { tokens, environment, colors } = useHjmNativeTheme();
  const { id } = item;
  const fixed = disabled || item.disabled === true;
  const draggable = sortable && !fixed;
  const pan = useMemo(() => Gesture.Pan()
    // Without it Gesture Handler sends the events to Reanimated: the worklets Babel plugin marks these callbacks too.
    .runOnJS(true)
    .enabled(draggable)
    .maxPointers(1)
    // Held or scrolled is decided natively, whatever this thread does.
    .activateAfterLongPress(engine.holdMs)
    .failOffsetX([-engine.slop, engine.slop])
    .failOffsetY([-engine.slop, engine.slop])
    .onBegin(event => drag.touch(id, event))
    .onStart(event => drag.pickUp(id, event))
    .onUpdate(event => drag.move(id, event))
    // Android can report the last movement only with the finger leaving. Always called, also when the touch is taken away.
    .onFinalize((event, success) => drag.release(id, success && Platform.OS === "android" ? event : null)), [drag, id, draggable]);
  const handle = <GestureDetector gesture={pan}>
    <View collapsable={false} onLayout={event => drag.measureHandle(id, event.nativeEvent.layout)}>
      {/* Localized text avoids iOS treating ordinal positions as percentages. */}
      <View accessible accessibilityRole="adjustable" accessibilityLabel={labels.handle(item)}
        accessibilityValue={{ text: labels.position(item, index + 1, total) }}
        accessibilityActions={[{ name: "decrement", label: labels.previous(item) }, { name: "increment", label: labels.next(item) }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === "increment" || nativeEvent.actionName === "decrement") {
            onMove(id, index + (nativeEvent.actionName === "increment" ? 1 : -1), "accessibility-action");
          }
        }}
        // The handle names the item only to assistive tech; a visible label repeated the row's own title (./sortable).
        style={{ alignItems: "center", justifyContent: "center", minHeight: control.minTouchTarget, minWidth: control.minTouchTarget }}><LucideGlyph icon={GripVertical} size={glyph.sm} color={handleOnly ? colors.textWeak : colors.text} /></View>
    </View>
  </GestureDetector>;
  return <Animated.View onLayout={event => drag.measureRow(id, event.nativeEvent.layout.height)} style={drag.row(id).style}>
    {/* Yoga `direction` mirrors the rows under HJM RTL even when the OS is LTR. */}
    <View style={{ alignItems: "center", direction: environment.direction, flexDirection: "row", gap: tokens.spacing.sm, paddingVertical: tokens.spacing.xs }}>
      {handleOnly ? null : handle}
      <View style={{ flex: 1, minWidth: 0 }}>{renderItem(item)}</View>
      {/* Same as Web: one row, the move pair side by side as named icon buttons at the trailing edge. */}
      {showMoveButtons ? <View style={{ flexDirection: "row", gap: tokens.spacing.xs }}>
        <IconButton tone="ghost" label={labels.previous(item)} disabled={fixed || index === 0} onPress={() => onMove(id, index - 1, "accessibility-action")}><ChevronGlyph direction="up" size={glyph.sm} color={colors.text} /></IconButton>
        <IconButton tone="ghost" edge="end" label={labels.next(item)} disabled={fixed || index === total - 1} onPress={() => onMove(id, index + 1, "accessibility-action")}><ChevronGlyph direction="down" size={glyph.sm} color={colors.text} /></IconButton>
      </View> : null}
      {handleOnly ? handle : null}
    </View>
  </Animated.View>;
});
