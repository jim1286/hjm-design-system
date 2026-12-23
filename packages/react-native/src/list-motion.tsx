import { listMotionRecipe, resolveListMotionChange } from "@hjmds/design-contracts/components/list-motion";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Animated, AppState, View } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { motionCurve } from "./internal/overlay-motion.js";
import { useHjmNativeTheme } from "./provider.js";
import { PhysicalLayer } from "./internal/physical-layer.js";

type Host = ComponentRef<typeof View>;
type Place = Readonly<{ x: number; y: number; width: number; height: number }>;
type Row = { host: Host | null; element: ReactNode; slide: (distance: number, delay: number) => void; enter: () => void };
const RowsContext = createContext<Map<string, Row> | null>(null);

/** Fabric reads layout synchronously in a layout effect. A host without it (the old architecture) shows the change at once. */
const rectOf = (host: Host | null) => (host as { getBoundingClientRect?: () => Place } | null)?.getBoundingClientRect?.() ?? null;

export type ListMotionProps = Readonly<{
  /** Row ids in display order, the same ids the `ListMotionRow`s carry. */
  ids: readonly string[];
  /** A List (or other column) whose rows are wrapped in `ListMotionRow`. */
  children: ReactNode;
  motion?: "system" | "none";
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Slides the rows of a short list to their new places after one row is added, removed or moved. Data changes at once; only
 * the picture follows, so a press during the motion acts on the real rows.
 */
export function ListMotion({ ids, children, motion = "system", layoutStyle }: ListMotionProps) {
  const { environment } = useHjmNativeTheme();
  const rows = useRef(new Map<string, Row>()).current;
  const container = useRef<Host>(null);
  const places = useRef<Readonly<{ rows: ReadonlyMap<string, Place>; height: number }>>({ rows: new Map(), height: 0 });
  const previous = useRef(ids);
  const [leaving, setLeaving] = useState<Readonly<{ id: string; element: ReactNode; place: Place; fade: Animated.Value }> | null>(null);
  const height = useRef(new Animated.Value(0)).current;
  const holding = useRef(false);
  const running = useRef<Animated.CompositeAnimation | null>(null);

  const measure = () => {
    const frame = rectOf(container.current);
    const next = new Map<string, Place>();
    if (frame) for (const [id, row] of rows) {
      const rect = rectOf(row.host);
      if (rect) next.set(id, { x: rect.x - frame.x, y: rect.y - frame.y, width: rect.width, height: rect.height });
    }
    return { rows: next, height: frame?.height ?? 0 };
  };

  useLayoutEffect(() => {
    const change = resolveListMotionChange(previous.current, ids);
    const before = places.current;
    previous.current = ids;
    const removed = change.kind === "remove" ? rows.get(change.id) : undefined;
    for (const id of [...rows.keys()]) if (!ids.includes(id)) rows.delete(id);
    // A new change ends the previous removal, whose held height would be measured as the list's own.
    running.current?.stop();
    height.setValue(0);
    holding.current = false;
    setLeaving(null);
    const after = measure();
    places.current = after;
    if (change.kind === "none" || motion === "none" || environment.reducedMotion || AppState.currentState !== "active") return;
    const delay = change.kind === "remove" ? listMotionRecipe.remove.closeDelay : 0;
    for (const [id, place] of after.rows) {
      const from = before.rows.get(id);
      if (change.kind === "insert" && change.id === id) rows.get(id)?.enter();
      else if (from && Math.abs(from.y - place.y) >= 1) rows.get(id)?.slide(from.y - place.y, delay);
    }
    const place = change.kind === "remove" ? before.rows.get(change.id) : undefined;
    if (change.kind !== "remove" || !removed || !place) return;
    const fade = new Animated.Value(1);
    setLeaving({ id: change.id, element: removed.element, place, fade });
    // Hold the old height until the rows have closed the gap, or the last row would slide over what follows the list.
    // Height is a layout property, so it runs on the JS driver, as ContentTransition's `animateHeight` does.
    holding.current = true;
    height.setValue(before.height);
    const animation = Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: listMotionRecipe.remove.duration, easing: motionCurve(listMotionRecipe.remove.easing), useNativeDriver: true }),
      Animated.timing(height, { toValue: after.height, delay, duration: listMotionRecipe.move.duration, easing: motionCurve(listMotionRecipe.move.easing), useNativeDriver: false }),
    ]);
    running.current = animation;
    animation.start(({ finished }) => {
      if (!finished) return;
      holding.current = false;
      height.setValue(0);
      setLeaving(null);
    });
  }, [ids.join("\u0000")]);
  useEffect(() => () => running.current?.stop(), []);

  return (
    // A row that grows by itself (a long name saved) changes the frame; later distances start from the measured places.
    <Animated.View ref={container} onLayout={() => { if (!holding.current) places.current = measure(); }} style={[layoutStyle, { minHeight: height }]}>
      <RowsContext.Provider value={rows}>{children}</RowsContext.Provider>
      {leaving ? (
        <PhysicalLayer key={leaving.id}>
        <Animated.View testID="hjm-list-motion-leaving" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ direction: environment.direction, position: "absolute", left: leaving.place.x, top: leaving.place.y, width: leaving.place.width, height: leaving.place.height, opacity: leaving.fade }}>
          {leaving.element}
        </Animated.View>
        </PhysicalLayer>
      ) : null}
    </Animated.View>
  );
}

/** One moving part of a row's position. Parts add up, so a second change continues from where the row is on screen. */
type Offset = Readonly<{ distance: number; delay: number; progress: Animated.Value }>;

export type ListMotionRowProps = Readonly<{ id: string; children: ReactNode }>;

export function ListMotionRow({ id, children }: ListMotionRowProps) {
  const rows = useContext(RowsContext);
  if (rows === null) throw new TypeError("ListMotionRow must render inside ListMotion");
  const host = useRef<Host>(null);
  const opacity = useRef(new Animated.Value(1)).current;
  const [offsets, setOffsets] = useState<readonly Offset[]>([]);
  const started = useRef(new Map<Offset, Animated.CompositeAnimation>()).current;
  useLayoutEffect(() => {
    rows.set(id, {
      host: host.current,
      element: children,
      slide: (distance, delay) => setOffsets((current) => [...current, { distance, delay, progress: new Animated.Value(1) }]),
      enter: () => {
        const { insert } = listMotionRecipe;
        opacity.setValue(0);
        setOffsets((current) => [...current, { distance: insert.distance, delay: 0, progress: new Animated.Value(1) }]);
        Animated.timing(opacity, { toValue: 1, duration: insert.duration, easing: motionCurve(insert.easing), useNativeDriver: true }).start();
      },
    });
  });
  useLayoutEffect(() => {
    for (const offset of offsets) {
      if (started.has(offset)) continue;
      const { move } = listMotionRecipe;
      const animation = Animated.timing(offset.progress, { toValue: 0, duration: move.duration, delay: offset.delay, easing: motionCurve(move.easing), useNativeDriver: true });
      started.set(offset, animation);
      animation.start(({ finished }) => {
        started.delete(offset);
        if (finished) setOffsets((current) => current.filter((item) => item !== offset));
      });
    }
  }, [offsets, started]);
  useEffect(() => () => { for (const animation of [...started.values()]) animation.stop(); opacity.stopAnimation(); }, [started, opacity]);
  return (
    // The outer box is what gets measured, so a row in motion still reports its real place.
    <View ref={host} collapsable={false}>
      <Animated.View style={{ opacity, transform: offsets.map(({ distance, progress }) => ({ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, distance] }) })) }}>{children}</Animated.View>
    </View>
  );
}
