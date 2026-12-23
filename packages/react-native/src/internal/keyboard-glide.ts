import { spring } from "@hjmds/design-contracts/foundations";
import { keyboardTransitionDuration } from "@hjmds/design-contracts/components/native-platform";
import { createContext, useCallback, useLayoutEffect, useState, type ComponentRef, type RefObject } from "react";
import { Animated, Easing, Platform, type KeyboardEvent, type View } from "react-native";

import { useHjmNativeTheme } from "../provider.js";
import { motionCurve } from "./overlay-motion.js";

/**
 * Moves what stands on the keyboard along with it (2026-12-23 iOS capture: sheets, dialogs and footers took their final
 * place in one frame and the keyboard rose after them). Three rules keep layout and motion from being seen apart:
 *
 * - The layout keeps the tall arrangement while anything moves; only native transforms run. It is cut once, after the
 *   rise has ended, and grows back once, as the fall starts.
 * - A running Animated value is never made to jump: its writes reach the main thread on their own schedule. The commit
 *   that changes the layout carries the opposite offset (`fixed`) on a plain View instead, so both land in one mount.
 *   What is seen is always `fixed` + `value`, which is 0 at rest.
 * - Animated transforms go on wrappers whose size the cut does not change, or on a footer that changes only when its own
 *   animation has already been written back: iOS re-applies the last committed transform to a view that is resized
 *   (RCTViewComponentView updateLayoutMetrics).
 *
 * At rest over a raised keyboard `fixed` and `value` still cancel each other, so the outer of the two views stands a
 * keyboard's height away from what is seen, empty, and iOS gives an empty view the touches on it. It therefore takes
 * `pointerEvents="box-none"` (2026-12-23 Utilverse 더치 정산: the footer's outer view lay unseen over 추가하기, 294pt above
 * the footer, and the button did not answer until the keyboard was closed).
 *
 * LayoutAnimation is not used: it takes the next commit of the whole app, whichever that is, and Fabric draws its
 * keyboard curve as a straight line.
 */
export type KeyboardLift = Readonly<{ inset: number; docked: boolean }>;

/** What the keyboard event said about its own motion; null applies the new layout at once. */
export type KeyboardTiming = Readonly<{ duration: number; easing: KeyboardEvent["easing"] }> | null;

/** iOS sends no duration when the keyboard does not animate. Android reports the keyboard only once it stands. */
export function keyboardTimingOf(event: Pick<KeyboardEvent, "duration" | "easing">): KeyboardTiming {
  return Platform.OS === "ios" && !(event.duration > 0) ? null : { duration: event.duration, easing: event.easing };
}

// iOS reports its keyboard curve only by name. Fitted to the keyboard's top edge in a 60fps capture (2026-12-23, 874pt
// tall screen: 787, 741, 696, 665, 634, 613 ... 545): critically damped, 23/s, squared error 0.0003.
const iosKeyboardSpring = { stiffness: 529, damping: 46, mass: 1, overshootClamping: true, restDisplacementThreshold: 0.5, restSpeedThreshold: 10 } as const;

type StartMotion = (value: Animated.Value, toValue: number) => Animated.CompositeAnimation;

function keyboardMotion(timing: KeyboardTiming): StartMotion {
  return (value, toValue) => {
    // Not setValue: the animated host writes its place back to the committed tree when an animation completes.
    if (timing === null) return Animated.timing(value, { toValue, duration: 0, useNativeDriver: true });
    // The keyboard already stands on Android, so this is a short catch-up of ours, not its own curve.
    if (Platform.OS !== "ios") return Animated.timing(value, { toValue, duration: keyboardTransitionDuration, easing: motionCurve("enter"), useNativeDriver: true });
    if (timing.easing === "keyboard") return Animated.spring(value, { toValue, ...iosKeyboardSpring, useNativeDriver: true });
    const curve = timing.easing === "easeIn" ? Easing.in(Easing.quad) : timing.easing === "easeOut" ? Easing.out(Easing.quad)
      : timing.easing === "easeInEaseOut" ? Easing.inOut(Easing.quad) : Easing.linear;
    return Animated.timing(value, { toValue, duration: timing.duration, easing: curve, useNativeDriver: true });
  };
}

export type GlideFrame = Readonly<{ y: number; height: number }>;
type Measurable = Pick<ComponentRef<typeof View>, "measureLayout">;

/**
 * Where a view stands in the committed layout, or null where the host cannot answer at once. `measureLayout` leaves
 * transforms out, so a place read mid-motion is the layout's own; `measure` would mix the two.
 */
export function measurePlace(ref: RefObject<unknown>, within: RefObject<unknown>): GlideFrame | null {
  const node = ref.current as Partial<Measurable> | null;
  const relative = within.current as ComponentRef<typeof View> | null;
  if (!node || !relative || typeof node.measureLayout !== "function") return null;
  let frame: GlideFrame | null = null;
  node.measureLayout(relative, (_x, y, _width, height) => { frame = { y, height }; }, () => undefined);
  return frame;
}

type PartOwner = Readonly<{
  /** Where the coming layout puts this part, seen from the present one. */
  predict(from: KeyboardLift, to: KeyboardLift): number;
  /** Its place in the present layout; null for a part the keyboard does not move. */
  measure(): GlideFrame | null;
}>;
type PartState = Readonly<{ fixed: number; moving: boolean }>;

class GlidePart {
  readonly value = new Animated.Value(0);
  owner: PartOwner = { predict: () => 0, measure: () => null };
  reducedMotion = false;
  publish: (state: PartState) => void = () => undefined;
  frame: GlideFrame | null = null;
  state: PartState = { fixed: 0, moving: false };
  /** Where `value` is, or is on its way to. */
  aim = 0;
  running = false;
  private absorbed = true;
  private run = 0;

  update(next: Partial<PartState>) {
    const state = { ...this.state, ...next };
    if (state.fixed === this.state.fixed && state.moving === this.state.moving) return;
    this.state = state;
    this.publish(state);
  }
  refresh() { this.frame = this.owner.measure() ?? this.frame; }
  /** The layout just changed under this part: keep it where it was seen. */
  absorb() {
    const before = this.frame, now = this.owner.measure();
    this.absorbed = before !== null && now !== null;
    if (before && now) this.update({ fixed: this.state.fixed + before.y - now.y });
    this.frame = now ?? before;
  }
  start(toValue: number, motion: StartMotion, onEnd: () => void) {
    const run = ++this.run;
    this.aim = toValue;
    this.running = true;
    // A replaced or stopped animation also reports its end; only the last one started speaks for the part.
    motion(this.value, toValue).start(() => { if (run !== this.run) return; this.running = false; onEnd(); });
  }
  /** Moves the part `net` away from its place in the present layout. */
  go(net: number, motion: StartMotion, onEnd: () => void) {
    const toValue = net - this.state.fixed;
    const absorbed = this.absorbed;
    this.absorbed = true;
    if (Math.abs(toValue - this.aim) < 0.01) return;
    if (absorbed) this.update({ moving: true });
    // Without a measured place the layout already shows the result, so the offset goes at once.
    this.start(toValue, absorbed ? motion : keyboardMotion(null), onEnd);
  }
  halt() { this.run += 1; this.running = false; this.value.stopAnimation(); }
  reset(value = 0) {
    this.halt();
    this.value.setValue(value);
    this.aim = value;
    this.update({ fixed: 0, moving: false });
  }
}

/** What a layout tells the content it holds, so a footer nested in it moves with the same keyboard. */
export type KeyboardGlideScope = Readonly<{
  add(part: GlidePart): () => void;
  /** Height the content of this layout loses between two lifts. */
  roomLost(from: KeyboardLift, to: KeyboardLift): number;
  held(): boolean;
  /** The colour the content stands on, for a footer in it that has to cover the body and paints no ground of its own. */
  ground?: string | undefined;
}>;
/**
 * Provided by whatever provides KeyboardAvoidanceContext, and read only where that is true: a region or an overlay turns
 * the latter off, which ends this one too.
 */
export const KeyboardGlideContext = createContext<KeyboardGlideScope | null>(null);

class GlideEngine {
  readonly parts = new Set<GlidePart>();
  /** Runs with every motion, so the cut also waits for the keyboard where no part of the layout moves. */
  private readonly clock = new GlidePart();
  goal: KeyboardLift;
  layout: KeyboardLift;
  timing: KeyboardTiming = null;
  held: () => boolean = () => false;
  room: KeyboardGlideScope["roomLost"] = (from, to) => to.inset - from.inset;
  commit: (layout: KeyboardLift) => void = () => undefined;
  leaving = false;
  placed: Readonly<{ layout: KeyboardLift; viewport: number; held: boolean }>;
  private starting = false;

  constructor(lift: KeyboardLift, viewport: number) {
    this.goal = lift;
    this.layout = lift;
    this.placed = { layout: lift, viewport, held: false };
    this.clock.reset(lift.inset);
  }
  readonly scope: KeyboardGlideScope = {
    add: part => {
      this.parts.add(part);
      part.refresh();
      // Mounted while the keyboard is on its way: join the motion instead of jumping at the cut.
      if (this.rising && !this.held()) part.go(part.owner.predict(this.layout, this.goal), keyboardMotion(this.timing), this.finish);
      return () => { this.parts.delete(part); part.reset(); this.finish(); };
    },
    roomLost: (from, to) => this.room(from, to),
    held: () => this.held(),
  };
  get rising() { return this.goal.inset > this.layout.inset; }
  get reducedMotion() { for (const part of this.parts) if (part.reducedMotion) return true; return false; }

  settle(instant: boolean) {
    if (this.held()) return;
    for (const part of this.parts) part.refresh();
    const motion: StartMotion = this.leaving && !this.reducedMotion
      ? (value, toValue) => Animated.spring(value, { toValue, ...spring.sheet, useNativeDriver: true })
      : keyboardMotion(instant ? null : this.timing);
    this.leaving = false;
    this.starting = true;
    this.clock.go(this.goal.inset, motion, this.finish);
    for (const part of this.parts) part.go(this.rising ? part.owner.predict(this.layout, this.goal) : 0, motion, this.finish);
    this.starting = false;
    this.finish();
  }
  /** Everything stands where the new layout will put it: cut the layout. A held surface waits for its release. */
  readonly finish = () => {
    if (this.starting || this.clock.running || this.held()) return;
    for (const part of this.parts) if (part.running) return;
    for (const part of this.parts) part.update({ moving: false });
    if (this.rising) this.commit(this.goal);
  };
  /** Offset still to travel for `part` to pass the edge the keyboard lifted it from. */
  distanceOut(part: GlidePart) { return this.layout.inset - part.state.fixed - part.aim; }
  leave(part: GlidePart, motion: StartMotion) {
    this.leaving = true;
    part.start(this.layout.inset - part.state.fixed, motion, () => undefined);
  }
  reset() {
    this.leaving = false;
    this.clock.reset(this.layout.inset);
    for (const part of this.parts) part.reset();
    this.settle(true);
  }
  halt() { this.clock.halt(); for (const part of this.parts) part.halt(); }
}

const sameLift = (a: KeyboardLift, b: KeyboardLift) => a.inset === b.inset && a.docked === b.docked;
const neverHeld = () => false;

export type KeyboardGlide = Readonly<{
  /** The keyboard the layout is drawn for: behind the real one until a rise has ended. */
  layout: KeyboardLift;
  /** The keyboard has come up further than the layout has been cut. */
  rising: boolean;
  scope: KeyboardGlideScope;
  /** `measured(from, to)` while a rise has not been cut into the layout yet, else 0. */
  pending(measured: (from: KeyboardLift, to: KeyboardLift) => number): number;
  distanceOut(part: GlidePart): number;
  leave(part: GlidePart, motion: StartMotion): void;
  /** Back to its place without motion, for a fresh opening. */
  reset(): void;
}>;

/**
 * The layout that meets the keyboard owns one of these; the parts it moves register with `useGlidePart`.
 * `held` keeps the keyboard's changes away from the surface (a finger holds it, or it is closing). It is a function read
 * when an event or a completion arrives, because either can come before a render has seen the change.
 * `viewport` is the height of the owner's layer: a window resized for the keyboard moves the surface by layout alone,
 * which a held surface must not follow either.
 */
export function useKeyboardGlide({ target, timing, viewport = 0, held = neverHeld, roomLost }: Readonly<{
  target: KeyboardLift;
  timing: KeyboardTiming;
  viewport?: number;
  held?: () => boolean;
  roomLost?: KeyboardGlideScope["roomLost"];
}>): KeyboardGlide {
  const [engine] = useState(() => new GlideEngine(target, viewport));
  const [layout, setLayout] = useState(target);
  engine.held = held;
  engine.commit = setLayout;
  if (roomLost) engine.room = roomLost;
  const isHeld = held();
  if (!isHeld) {
    if (!sameLift(engine.goal, target)) engine.goal = target;
    engine.timing = timing;
  }
  // A window that resized itself has nothing to move, nor has a layout nobody registered a part with (KeyboardAvoiding
  // around children it cannot know). A layout that only has to be cut late registers a part that stays (`stillPart`).
  const resized = !isHeld && !engine.placed.held && engine.placed.viewport !== viewport;
  const instant = timing === null || resized || engine.reducedMotion || engine.parts.size === 0;
  const goal = engine.goal;
  // Growing back (or a change without motion) belongs to this very commit; a rise waits for `finish`.
  const next = !isHeld && !sameLift(goal, layout) && (instant || goal.inset <= layout.inset) ? goal : layout;
  if (next !== layout) setLayout(next);
  engine.layout = next;
  useLayoutEffect(() => {
    const { placed } = engine;
    engine.placed = { layout: next, viewport, held: isHeld };
    if (placed.layout !== next ? !instant : isHeld && placed.viewport !== viewport) for (const part of engine.parts) part.absorb();
    engine.settle(instant);
  }, [engine, goal, instant, isHeld, next, viewport]);
  useLayoutEffect(() => () => engine.halt(), [engine]);
  const [api] = useState(() => ({
    scope: engine.scope,
    pending: (measured: KeyboardGlideScope["roomLost"]) => engine.rising ? measured(engine.layout, engine.goal) : 0,
    distanceOut: (part: GlidePart) => engine.distanceOut(part),
    leave: (part: GlidePart, motion: StartMotion) => engine.leave(part, motion),
    reset: () => engine.reset(),
  }));
  return { ...api, layout: next, rising: goal.inset > next.inset };
}

export type GlidePartView = Readonly<{
  part: GlidePart;
  /** On an `Animated.View` around the part, which carries no other transform. */
  value: Animated.Value;
  /** On a plain View beside it; both must keep `collapsable={false}`, or flattening would re-parent a focused input. */
  fixedStyle: Readonly<{ transform?: { translateY: number }[] }>;
  /** Away from its place, so what is behind it needs covering. */
  moving: boolean;
  /** Call from `onLayout`: content that changes the part's place is not the keyboard's movement. */
  refresh(): void;
}>;

/** For a body that keeps its place under the rising keyboard and is cut once the keyboard covers what it loses. */
export const stillPart: PartOwner = { predict: () => 0, measure: () => null };

/** One thing the keyboard moves. `scope` null leaves it in place. */
export function useGlidePart(scope: KeyboardGlideScope | null, owner: PartOwner): GlidePartView {
  const { environment } = useHjmNativeTheme();
  const [part] = useState(() => new GlidePart());
  const [state, setState] = useState<PartState>(part.state);
  part.owner = owner;
  part.reducedMotion = environment.reducedMotion;
  part.publish = setState;
  useLayoutEffect(() => scope?.add(part), [part, scope]);
  // A held part's place is the one it had when it was caught: a window growing under it reports the new one to onLayout
  // before the commit that has to be compared with the old one.
  const refresh = useCallback(() => { if (!scope?.held()) part.refresh(); }, [part, scope]);
  return { part, value: part.value, fixedStyle: state.fixed === 0 ? {} : { transform: [{ translateY: state.fixed }] }, moving: state.moving, refresh };
}
