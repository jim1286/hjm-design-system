import { listMotionRecipe, resolveListMotionChange, resolveListMotionLines, type ListMotionCrossing } from "@hjmds/design-contracts/components/list-motion";
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Animated, AppState, View } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { inkAt, predictCrossings, predictLines, predictShifts, type LineMove } from "./internal/list-motion-shifts.js";
import { motionCurve } from "./internal/overlay-motion.js";
import { ListItemMotionContext, type ListItemMotion } from "./internal/slot-contexts.js";
import { useHjmNativeTheme } from "./provider.js";
import { PhysicalLayer } from "./internal/physical-layer.js";

type Host = ComponentRef<typeof View>;
type Place = Readonly<{ x: number; y: number; width: number; height: number }>;
/** `host` is measured, `body` moves: a row in motion still reports its real place. */
type Row = Readonly<{ host: Host | null; body: Host | null; element: ReactNode }>;
/** `rides` and `entered` are what the row was still doing when it left, so its copy starts from what the reader sees. */
type Leaving = Readonly<{
  element: ReactNode;
  place: Place;
  fade: Animated.Value;
  rides: readonly Readonly<{ progress: Animated.Value; distance: number }>[];
  entered: Animated.Value | null;
  /** How far it had faded under a row that passed it. */
  ink: number;
}>;
/**
 * What one change set in motion. The rows it shifts and the height it holds share one progress (1 is the old picture, 0 the
 * new), so the last row and the edge below it cannot drift apart. Changes add up: a second one starts from the picture on
 * screen while the first runs on.
 */
type Move = Readonly<{
  seq: number;
  progress: Animated.Value;
  /** What `progress` last showed, for a row that leaves while others pass it. */
  now: { left: number };
  delay: number;
  shifts: ReadonlyMap<string, number>;
  hold: number;
  /** The row a reorder moved: drawn over the ones it passes, which fade while it does. */
  raised: string | null;
  crossings: ReadonlyMap<string, ListMotionCrossing>;
  /** The line above each row, by index in the order on screen now. */
  lines: readonly (LineMove | null)[];
  entering: Readonly<{ id: string; fade: Animated.Value }> | null;
  leaving: Leaving | null;
}>;
type Plan = Readonly<{
  key: string;
  ids: readonly string[];
  seq: number;
  /** Where the rows were when the ids changed; null for a change that shows at once. */
  before: ReadonlyMap<string, Place> | null;
  linesOf: ((shifts: ReadonlyMap<string, number>) => readonly (LineMove | null)[]) | null;
  moves: readonly Move[];
  /** A new row that is laid out but not yet given its height. Only ever lives between two commits of one layout effect. */
  measuring: string | null;
}>;
type RowsPlan = Readonly<{ moves: readonly Move[]; measuring: string | null; last: string | undefined }>;

type Rows = Map<string, Row> & { handled?: string };
const RowsContext = createContext<Rows | null>(null);
const PlanContext = createContext<RowsPlan>({ moves: [], measuring: null, last: undefined });
const still: readonly Move[] = [];
/**
 * How far outside its own place a row can be pressed. A moving row is drawn over other rows' places, but iOS and Android
 * look for a touch outside a view's bounds only as far as its last layout said its content reaches, and a transform alone
 * causes no layout. A hitSlop counts as content, so it is there from the first one; the views that carry it are `box-none`
 * and take no press themselves.
 */
const reach = { top: 10_000, bottom: 10_000 };

/** Fabric reads layout synchronously. A host without it (the old architecture) shows the change at once. */
const rectOf = (host: Host | null | undefined) => (host as { getBoundingClientRect?: () => Place } | null | undefined)?.getBoundingClientRect?.() ?? null;
/** An earlier move without the row that has left it: a row that comes back under the same id starts anew. */
const without = (move: Move, id: string | null): Move => {
  if (id === null) return move.leaving ? { ...move, leaving: null } : move;
  const shifts = new Map(move.shifts);
  shifts.delete(id);
  const crossings = new Map(move.crossings);
  crossings.delete(id);
  return { ...move, shifts, crossings, raised: move.raised === id ? null : move.raised, entering: move.entering?.id === id ? null : move.entering, leaving: null };
};
const held = (progress: Animated.Value, distance: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [0, distance] });
type Fade = Animated.Value | Animated.AnimatedInterpolation<number>;
/** Ink over the way a move has come; `progress` counts the way that is left. */
const ink = (progress: Animated.Value, stops: readonly (readonly [way: number, opacity: number])[]): Fade =>
  progress.interpolate({ inputRange: stops.map(([way]) => 1 - way).reverse(), outputRange: stops.map(([, opacity]) => opacity).reverse(), extrapolate: "clamp" });
/** Fades multiply, so one that starts goes on from the ink on screen. */
const together = (fades: readonly Fade[]): 1 | Fade => fades.length === 0 ? 1 : fades.reduce((all, fade) => Animated.multiply(all, fade));
const passing = (progress: Animated.Value, [start, faded, returning, end]: ListMotionCrossing) => ink(progress, [[start, 1], [faded, listMotionRecipe.passed.opacity], [returning, listMotionRecipe.passed.opacity], [end, 1]]);
const lineAt = (moves: readonly Move[], index: number): ListItemMotion["line"] => {
  const lines = moves.flatMap(({ progress, lines: all }) => all[index] ? [{ progress, ...all[index]! }] : []);
  return {
    opacity: together(lines.flatMap(({ progress, hidden }) => hidden ? [ink(progress, [[0, hidden[0] > 0 ? 1 : 0], [hidden[0], 0], [hidden[1], 0], [1, 1]])] : [])),
    transform: lines.flatMap(({ progress, distance }) => distance === 0 ? [] : [{ translateY: held(progress, distance) }]),
  };
};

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
 *
 * Fabric may show any commit on its own, so each one has to be a right picture by itself: the render that changes the rows
 * also puts them back where they were. Undoing the new layout from an effect let it show for a frame.
 */
export function ListMotion({ ids, children, motion = "system", layoutStyle }: ListMotionProps) {
  const { environment } = useHjmNativeTheme();
  const rows = useRef<Rows>(new Map<string, Row>()).current;
  const container = useRef<Host>(null);
  const running = useRef(new Map<number, readonly Animated.CompositeAnimation[]>()).current;
  const key = ids.join("\u0000");
  const [plan, setPlan] = useState<Plan>(() => {
    resolveListMotionChange(ids, ids); // refuses duplicate ids from the first render on
    return { key, ids, seq: 0, before: null, linesOf: null, moves: still, measuring: null };
  });

  const measure = () => {
    const frame = rectOf(container.current);
    const places = new Map<string, Place>();
    if (frame) for (const [id, row] of rows) {
      const rect = rectOf(row.host);
      if (rect) places.set(id, { x: rect.x - frame.x, y: rect.y - frame.y, width: rect.width, height: rect.height });
    }
    return places;
  };

  if (key !== plan.key) {
    // The hosts still hold the previous commit here, which is the one moment the old places can be read.
    const change = resolveListMotionChange(plan.ids, ids);
    const animates = change.kind !== "none" && motion !== "none" && !environment.reducedMotion && AppState.currentState === "active";
    const before = animates ? measure() : null;
    const predicted = before && predictShifts(change, plan.ids, ids, before);
    const seq = plan.seq + 1;
    if (!before || !predicted) setPlan({ key, ids, seq, before: null, linesOf: null, moves: still, measuring: null });
    else {
      const place = change.kind === "remove" ? before.get(change.id) : undefined;
      const inserted = change.kind === "insert" ? change.id : null;
      const removed = change.kind === "remove" ? change.id : null;
      const linesOf = (shifts: ReadonlyMap<string, number>) => predictLines(change, plan.ids, ids, before, shifts);
      const { moved, crossings } = change.kind === "move" ? predictCrossings(plan.ids, ids, rows.handled ?? null, before, predicted.shifts) : { moved: null, crossings: new Map() };
      // A line that is still moving belongs to its place in the list, which another row's item may draw now.
      const places = resolveListMotionLines(change, plan.ids, ids);
      const follow = (earlier: Move): Move => ({ ...without(earlier, removed), lines: places.map((line) => line === null || line.from === null ? null : earlier.lines[line.from] ?? null) });
      const progress = new Animated.Value(1), now = { left: 1 };
      progress.addListener(({ value }) => { now.left = value; });
      const move: Move = {
        seq,
        progress,
        now,
        delay: change.kind === "remove" ? listMotionRecipe.remove.closeDelay : 0,
        shifts: inserted === null ? predicted.shifts : new Map([...predicted.shifts, [inserted, listMotionRecipe.insert.distance]]),
        // With no row left to hold the height, the frame gives up all it shows, earlier holds included.
        hold: ids.length > 0 ? predicted.hold : rectOf(container.current)!.height,
        raised: moved,
        crossings,
        lines: linesOf(predicted.shifts),
        entering: inserted === null ? null : { id: inserted, fade: new Animated.Value(0) },
        leaving: removed !== null && place ? {
          element: rows.get(removed)?.element, place, fade: new Animated.Value(1),
          rides: plan.moves.flatMap(({ progress, shifts }) => shifts.has(removed) ? [{ progress, distance: shifts.get(removed)! }] : []),
          entered: plan.moves.find((earlier) => earlier.entering?.id === removed)?.entering?.fade ?? null,
          ink: plan.moves.reduce((left, { now: seen, crossings: passed }) => passed.has(removed) ? left * inkAt(passed.get(removed)!, 1 - seen.left) : left, 1),
        } : null,
      };
      setPlan({ key, ids, seq, before, linesOf, measuring: inserted, moves: ids.length > 0 ? [...plan.moves.map(follow), move] : [move] });
    }
  }

  useLayoutEffect(() => {
    for (const id of [...rows.keys()]) if (!plan.ids.includes(id)) rows.delete(id);
    const { before, linesOf, measuring, seq } = plan;
    const move = plan.moves.find((item) => item.seq === seq);
    if (!before || !move) return;
    const revise = (next: Move | null) => setPlan((current) => current.seq !== seq ? current : {
      ...current, measuring: null, moves: current.moves.flatMap((item) => item.seq !== seq ? [item] : next ? [next] : []),
    });
    const height = measuring === null ? 0 : rectOf(rows.get(measuring)?.body)?.height;
    // A row that cannot be measured must not stay without height.
    if (height === undefined) { revise(null); return; }
    const after = measure();
    const at = measuring === null ? -1 : plan.ids.indexOf(measuring);
    const shifts = new Map(move.shifts);
    let off = measuring !== null;
    plan.ids.forEach((id, index) => {
      const from = before.get(id), to = after.get(id);
      if (!from || !to) return;
      const distance = from.y - to.y - (measuring !== null && index > at ? height : 0);
      if (Math.abs(distance - (shifts.get(id) ?? 0)) < 1) return;
      off = true;
      if (Math.abs(distance) < 1) shifts.delete(id); else shifts.set(id, distance);
    });
    // The new row takes its height in the same commit that draws the rows under it where they were.
    if (off) revise({ ...move, shifts, lines: linesOf!(shifts) });
  }, [plan.seq, plan.measuring]);

  useLayoutEffect(() => {
    const stop = (seq: number) => {
      const animations = running.get(seq);
      running.delete(seq);
      for (const animation of animations ?? []) animation.stop();
    };
    for (const seq of [...running.keys()]) if (!plan.moves.some((move) => move.seq === seq)) stop(seq);
    if (plan.measuring !== null) return;
    const { move: recipe, insert, remove } = listMotionRecipe;
    for (const { seq, progress, delay, entering, leaving } of plan.moves) {
      if (running.has(seq)) continue;
      // The copy fades from the opacity the row had reached; both at once would first brighten it.
      leaving?.entered?.stopAnimation();
      // Everything a row or the height rides on stays off the native driver. Once that driver has moved a view, iOS ignores
      // the transform and opacity of every later commit (RCTViewComponentView.mm, `_propKeysManagedByAnimated`), and a
      // second change would flash its new places again. It also keeps `progress` readable while it runs.
      const close = Animated.timing(progress, { toValue: 0, delay, duration: recipe.duration, easing: motionCurve(recipe.easing), useNativeDriver: false });
      const fades = [
        ...(entering ? [Animated.timing(entering.fade, { toValue: 1, delay: insert.delay, duration: insert.duration, easing: motionCurve(insert.easing), useNativeDriver: false })] : []),
        // The leaving copy is a new view each time, so the native driver has nothing to spoil there.
        ...(leaving ? [Animated.timing(leaving.fade, { toValue: 0, duration: remove.duration, easing: motionCurve(remove.easing), useNativeDriver: true })] : []),
      ];
      const animations = [close, ...fades];
      running.set(seq, animations);
      for (const fade of fades) fade.start();
      // React Native also ends an animation, unfinished, when the last view using its value unmounts. Nothing shows the move
      // any more then, but left in the plan it would shift a row that comes back under the same id.
      close.start(() => {
        if (running.get(seq) === animations) setPlan((current) => ({ ...current, moves: current.moves.filter((move) => move.seq !== seq) }));
      });
    }
  }, [plan.moves, plan.measuring, running]);
  useLayoutEffect(() => () => {
    const animations = [...running.values()].flat();
    running.clear();
    for (const animation of animations) animation.stop();
  }, [running]);

  const last = plan.ids.at(-1);
  const rowsPlan = useMemo(() => ({ moves: plan.moves, measuring: plan.measuring, last }), [plan.moves, plan.measuring, last]);
  // By row, for the List inside: the line after a row is the one above the next.
  const items = useMemo(() => plan.ids.map((id, index): ListItemMotion => ({ raised: plan.moves.some((move) => move.raised === id), line: lineAt(plan.moves, index + 1) })), [plan.moves, plan.ids]);
  // The last row holds the height while there is one (ListMotionRow); an emptied list leaves only this frame to do it.
  const emptied = last === undefined ? plan.moves[0] : undefined;
  const leaving = plan.moves.find((move) => move.leaving);
  return (
    <Animated.View ref={container} style={[layoutStyle, emptied ? { minHeight: held(emptied.progress, emptied.hold) } : null]}>
      <RowsContext.Provider value={rows}><PlanContext.Provider value={rowsPlan}><ListItemMotionContext.Provider value={items}>{children}</ListItemMotionContext.Provider></PlanContext.Provider></RowsContext.Provider>
      {leaving?.leaving ? (
        <PhysicalLayer key={leaving.seq}>
        <Animated.View testID="hjm-list-motion-leaving" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ direction: environment.direction, position: "absolute", left: leaving.leaving.place.x, top: leaving.leaving.place.y, width: leaving.leaving.place.width, height: leaving.leaving.place.height, opacity: leaving.leaving.entered ? Animated.multiply(leaving.leaving.entered, leaving.leaving.ink) : leaving.leaving.ink,
            transform: leaving.leaving.rides.map(({ progress, distance }) => ({ translateY: held(progress, distance) })) }}>
          {/* The fade is on a view of its own: it runs on the native driver, and the place around it does not. */}
          <Animated.View style={{ opacity: leaving.leaving.fade }}>{leaving.leaving.element}</Animated.View>
        </Animated.View>
        </PhysicalLayer>
      ) : null}
    </Animated.View>
  );
}

export type ListMotionRowProps = Readonly<{ id: string; children: ReactNode }>;

export function ListMotionRow({ id, children }: ListMotionRowProps) {
  const rows = useContext(RowsContext);
  if (rows === null) throw new TypeError("ListMotionRow must render inside ListMotion");
  const { moves, measuring, last } = useContext(PlanContext);
  const host = useRef<Host>(null);
  const body = useRef<Host>(null);
  useLayoutEffect(() => { rows.set(id, { host: host.current, body: body.current, element: children }); });
  const entering = moves.find((move) => move.entering?.id === id)?.entering;
  const fades = [...(entering ? [entering.fade] : []), ...moves.flatMap(({ progress, crossings }) => crossings.has(id) ? [passing(progress, crossings.get(id)!)] : [])];
  return (
    // Always present, so becoming the last row does not remount the content. The zIndex is for a column that is not a List.
    <View pointerEvents="box-none" style={{ zIndex: moves.some((move) => move.raised === id) ? 1 : 0 }} onTouchStart={() => { rows.handled = id; }}>
      {/* What gets measured. A new row is out of the flow until its height is known, so it pushes nothing before its move is planned. */}
      <View ref={host} collapsable={false} pointerEvents="box-none" style={measuring === id ? { height: 0 } : undefined}>
        <Animated.View ref={body} pointerEvents="box-none" hitSlop={reach} style={{
          ...(measuring === id ? { position: "absolute", top: 0, left: 0, right: 0 } : {}),
          opacity: together(fades),
          transform: moves.flatMap(({ shifts, progress }) => shifts.has(id) ? [{ translateY: held(progress, shifts.get(id)!) }] : []),
        }}><ListItemMotionContext.Provider value={null}>{children}</ListItemMotionContext.Provider></Animated.View>
      </View>
      {/* A card clips to its own height, so the height is held inside it: held around the list, the last row was cut off
          while it still stood below the shrunken card. */}
      {last === id ? moves.map(({ seq, progress, hold }) => hold > 0 ? <Animated.View key={seq} testID="hjm-list-motion-hold" pointerEvents="none" style={{ height: held(progress, hold) }} /> : null) : null}
    </View>
  );
}
