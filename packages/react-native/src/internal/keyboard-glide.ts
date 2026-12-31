import { spring } from "@hjmds/design-contracts/foundations";
import { keyboardTransitionDuration } from "@hjmds/design-contracts/components/native-platform";
import { createContext, useCallback, useEffect, useLayoutEffect, useState, type ComponentRef, type RefObject } from "react";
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
 *   It is foretold (`foresee`) and set together with the layout; `absorb` only corrects it. Measured first and set from
 *   the layout effect it was a commit of its own, and on Android a scroll's state update on the UI thread mounts whatever
 *   is committed by then: the footer stood two keyboards high for up to 0.47 s (2026-12-26 Spint letter, emulator).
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
 * The keyboard does not wait for us: UIKit starts it with the event, and a surface that went through a render first left
 * two frames after it, half under it (2026-12-23 iOS capture of a comment field: the same curve, 35 ms late). So a rise,
 * which changes no layout yet, starts in the event itself (`meet`), and every motion joins the keyboard's curve where the
 * keyboard is by then instead of starting it over (`keyboardMotion`).
 *
 * LayoutAnimation is not used: it takes the next commit of the whole app, whichever that is, and Fabric draws its
 * keyboard curve as a straight line.
 */
export type KeyboardLift = Readonly<{ inset: number; docked: boolean }>;

/** What the keyboard event said about its own motion, and when (`performance.now()`); null applies the new layout at once. */
export type KeyboardTiming = Readonly<{ duration: number; easing: KeyboardEvent["easing"]; at: number }> | null;

/**
 * Call it in the event's own listener. iOS sends no duration when the keyboard does not animate. Android reports the
 * keyboard only once it stands.
 */
export function keyboardTimingOf(event: Pick<KeyboardEvent, "duration" | "easing">): KeyboardTiming {
  return Platform.OS === "ios" && !(event.duration > 0) ? null : { duration: event.duration, easing: event.easing, at: performance.now() };
}

// iOS reports its keyboard curve only by name. Fitted to the keyboard's top edge in a 60fps capture (2026-12-23, 874pt
// tall screen: 787, 741, 696, 665, 634, 613 ... 545): critically damped, 23/s, squared error 0.0003. Written out instead of
// given to Animated.spring, which can only begin at rest. The event's 250 ms is not this curve's length: after 400 ms 0.1%
// is left, less than half a point of any keyboard.
const iosKeyboardCurve = (ms: number) => { const x = 0.023 * ms; return 1 - (1 + x) * Math.exp(-x); };
const iosKeyboardLength = 400;
/** Whether the keyboard of that event is still moving. Android's stands from the start. */
export const keyboardUnderWay = (timing: KeyboardTiming) => timing !== null && Platform.OS === "ios"
  && performance.now() - timing.at < (timing.easing === "keyboard" ? iosKeyboardLength : timing.duration);
/** The step of an Animated frame list (TimingAnimation.js). */
const frameTime = 1000 / 60;

/** `underWay`: the value already runs on this very motion and only gets another goal. */
type StartMotion = (value: Animated.Value, toValue: number, underWay: boolean) => Animated.CompositeAnimation;
/** `of`: the keyboard motion it belongs to, null for one of our own. */
type Motion = Readonly<{ of: KeyboardTiming; start: StartMotion }>;

/** Made once for everything that starts together, so that nested parts share one place on the curve. */
function keyboardMotion(timing: KeyboardTiming): Motion {
  const now = performance.now();
  return { of: timing, start: (value, toValue, underWay) => {
    // Not setValue: the animated host writes its place back to the committed tree when an animation completes.
    if (timing === null) return Animated.timing(value, { toValue, duration: 0, useNativeDriver: true });
    // The keyboard already stands on Android, so this is a short catch-up of ours, not its own curve.
    if (Platform.OS !== "ios") return Animated.timing(value, { toValue, duration: keyboardTransitionDuration, easing: motionCurve("enter"), useNativeDriver: true });
    const named = timing.easing === "easeIn" ? Easing.in(Easing.quad) : timing.easing === "easeOut" ? Easing.out(Easing.quad)
      : timing.easing === "easeInEaseOut" ? Easing.inOut(Easing.quad) : Easing.linear;
    const [length, curve] = timing.easing === "keyboard" ? [iosKeyboardLength, iosKeyboardCurve]
      : [timing.duration, (ms: number) => named(Math.min(1, ms / timing.duration))];
    // Where the keyboard is by now, plus the frame every step is late: Animated computes it for the display link's
    // `timestamp`, the refresh that has passed (RCTNativeAnimatedNodesManager stepAnimations), and it shows at the next.
    // What the way to the main thread and to its first step takes cannot be known here and is left out: a surface can
    // still trail by that.
    const from = Math.min(length, now - timing.at + frameTime);
    const passed = underWay ? curve(from) : 0;
    const duration = length - from;
    return Animated.timing(value, { toValue, duration, easing: x => x >= 1 ? 1 : (curve(from + x * duration) - passed) / (1 - passed), useNativeDriver: true });
  } };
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
  /** `fixed` before it was set for a layout that is still to be committed; null when nothing is foretold. */
  private unforeseen: number | null = null;
  private run = 0;
  private motion: KeyboardTiming = null;

  update(next: Partial<PartState>) {
    const state = { ...this.state, ...next };
    if (state.fixed === this.state.fixed && state.moving === this.state.moving) return;
    this.state = state;
    this.publish(state);
  }
  refresh() { this.frame = this.owner.measure() ?? this.frame; }
  /** Call in the batch that changes the layout: the offset that keeps this part where it is seen goes into that commit. */
  foresee(from: KeyboardLift, to: KeyboardLift) {
    if (this.frame === null) return;
    this.unforeseen ??= this.state.fixed;
    this.update({ fixed: this.unforeseen - this.owner.predict(from, to) });
  }
  /** The layout just changed under this part: keep it where it was seen. */
  absorb() {
    const before = this.frame, now = this.owner.measure();
    const fixed = this.unforeseen ?? this.state.fixed;
    this.unforeseen = null;
    this.absorbed = before !== null && now !== null;
    this.update({ fixed: before && now ? fixed + before.y - now.y : fixed });
    this.frame = now ?? before;
  }
  /** The foretold layout did not come, or came without motion, where only an offset that already rests may stay. */
  forget(changed: boolean) {
    if (this.unforeseen === null) return;
    const fixed = this.unforeseen;
    this.unforeseen = null;
    if (!changed || Math.abs(this.state.fixed + this.aim) >= 0.01) this.update({ fixed });
  }
  start(toValue: number, motion: Motion, onEnd: () => void) {
    const run = ++this.run;
    const underWay = this.running && motion.of !== null && this.motion === motion.of;
    this.aim = toValue;
    this.running = true;
    this.motion = motion.of;
    // A replaced or stopped animation also reports its end; only the last one started speaks for the part.
    motion.start(this.value, toValue, underWay).start(() => { if (run !== this.run) return; this.running = false; onEnd(); });
  }
  /** Moves the part `net` away from its place in the present layout. */
  go(net: number, motion: Motion, onEnd: () => void) {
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
    this.unforeseen = null;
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
  /** Counts the events `meet` was told of. */
  private events = 0;
  /** The event `goal` was taken from ahead of its render. */
  ahead = 0;
  timing: KeyboardTiming = null;
  held: () => boolean = () => false;
  room: KeyboardGlideScope["roomLost"] = (from, to) => to.inset - from.inset;
  commit: (layout: KeyboardLift) => void = () => undefined;
  leaving = false;
  placed: Readonly<{ layout: KeyboardLift; viewport: number; held: boolean }>;
  private starting = false;
  /** The layout has left the screen. Its parts leave after it, and each one asks whether the rise is over. */
  gone = false;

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

  /**
   * The keyboard event, ahead of the render it asks for. Only what leaves the layout alone can start here; a fall makes
   * the layout grow back, which is the render's to do (it only gets its offsets from here), and so is all that goes
   * without motion.
   */
  readonly meet = (lift: KeyboardLift, timing: KeyboardTiming): number => {
    const event = ++this.events;
    if (this.held() || sameLift(lift, this.goal)) return event;
    if (timing === null || this.reducedMotion || this.parts.size === 0) return event;
    if (lift.inset < this.layout.inset) { for (const part of this.parts) part.foresee(this.layout, lift); return event; }
    this.goal = lift;
    this.timing = timing;
    this.ahead = event;
    this.settle(false);
    return event;
  };

  settle(instant: boolean) {
    if (this.held()) return;
    for (const part of this.parts) part.refresh();
    const motion: Motion = this.leaving && !this.reducedMotion
      ? { of: null, start: (value, toValue) => Animated.spring(value, { toValue, ...spring.sheet, useNativeDriver: true }) }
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
    if (this.gone || this.starting || this.clock.running || this.held()) return;
    for (const part of this.parts) if (part.running) return;
    for (const part of this.parts) part.update({ moving: false });
    if (!this.rising) return;
    for (const part of this.parts) part.foresee(this.layout, this.goal);
    this.commit(this.goal);
  };
  /** Offset still to travel for `part` to pass the edge the keyboard lifted it from. */
  distanceOut(part: GlidePart) { return this.layout.inset - part.state.fixed - part.aim; }
  leave(part: GlidePart, motion: StartMotion) {
    this.leaving = true;
    part.start(this.layout.inset - part.state.fixed, { of: null, start: motion }, () => undefined);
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
  /** The keyboard the layout is on its way to; a held surface keeps the one it was caught with. */
  goal: KeyboardLift;
  /** The keyboard has come up further than the layout has been cut. */
  rising: boolean;
  scope: KeyboardGlideScope;
  /** Call from the keyboard event. The state update that brings it here as `target` takes the answer along, as `event`. */
  meet(lift: KeyboardLift, timing: KeyboardTiming): number;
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
 * `event` is what `meet` answered for the event `target` comes from, 0 before the first.
 * `viewport` is the height of the owner's layer: a window resized for the keyboard moves the surface by layout alone,
 * which a held surface must not follow either.
 */
export function useKeyboardGlide({ target, timing, event, viewport = 0, held = neverHeld, roomLost }: Readonly<{
  target: KeyboardLift;
  timing: KeyboardTiming;
  event: number;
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
  // A render of something else (the field's focus) can come between the event and its state update, and would take the goal
  // back; it still carries an older event. Any other render is right, whatever `meet` made of the same event: it knows the
  // size the layer has by now. Told apart by the target's value, a keyboard that changed together with the window left a
  // sheet 360pt too high (2026-12-24 review: an iPad turned with its shortcut bar up).
  if (!isHeld && event >= engine.ahead && !sameLift(engine.goal, target)) {
    engine.goal = target;
    // What a held surface has left to do once it is let go is its own motion; the keyboard's is over.
    engine.timing = timing !== null && engine.placed.held ? { ...timing, at: performance.now() } : timing;
  }
  // A window that resized itself has nothing to move, nor has a layout nobody registered a part with (KeyboardAvoiding
  // around children it cannot know). A layout that only has to be cut late registers a part that stays (`stillPart`).
  const resized = !isHeld && !engine.placed.held && engine.placed.viewport !== viewport;
  const instant = engine.timing === null || resized || engine.reducedMotion || engine.parts.size === 0;
  const goal = engine.goal;
  // Growing back (or a change without motion) belongs to this very commit; a rise waits for `finish`.
  const next = !isHeld && !sameLift(goal, layout) && (instant || goal.inset <= layout.inset) ? goal : layout;
  if (next !== layout) setLayout(next);
  engine.layout = next;
  useLayoutEffect(() => {
    const { placed } = engine;
    engine.placed = { layout: next, viewport, held: isHeld };
    const changed = placed.layout !== next;
    const absorbs = changed ? !instant : isHeld && placed.viewport !== viewport;
    for (const part of engine.parts) if (absorbs) part.absorb(); else part.forget(changed);
    engine.settle(instant);
    // `event`: a goal of `meet` that was taken back before any render saw it leaves everything else here as it was.
  }, [engine, event, goal, instant, isHeld, next, viewport]);
  useLayoutEffect(() => {
    engine.gone = false;
    // Halted alone, a screen closed during the rise measured and cut itself once more for every part that left it.
    return () => { engine.gone = true; engine.halt(); };
  }, [engine]);
  const [api] = useState(() => ({
    scope: engine.scope,
    meet: engine.meet,
    pending: (measured: KeyboardGlideScope["roomLost"]) => engine.rising ? measured(engine.layout, engine.goal) : 0,
    distanceOut: (part: GlidePart) => engine.distanceOut(part),
    leave: (part: GlidePart, motion: StartMotion) => engine.leave(part, motion),
    reset: () => engine.reset(),
  }));
  return { ...api, layout: next, goal, rising: goal.inset > next.inset };
}

/**
 * Runs `then` once the layout committed last is on screen. A native animation reports back from the main thread, which has
 * mounted that layout by then. What JavaScript sends by itself can reach it together with the layout, or on Android ahead
 * of it. Call it from an effect; the answer takes it back.
 */
export function afterMount(then: () => void): () => void {
  const passed = Animated.timing(new Animated.Value(0), { toValue: 1, duration: 0, useNativeDriver: true });
  const task = setTimeout(() => passed.start(({ finished }) => { if (finished) then(); }), 0);
  return () => { clearTimeout(task); passed.stop(); };
}

/**
 * `contentInset` for a scroller whose content fills it (`flexGrow`) and is cut by `inset`. iOS applies one commit as props,
 * content size, frame: the content shrinks to its own height while the scroller is still tall, has nowhere to scroll, and
 * UIKit takes the offset back to 0. The reveal had already been answered by then, and the focused field stayed behind the
 * footer (2026-12-26 Spint letter, React Native 0.88). Room at the end, given with the props of that commit, keeps the
 * offset; it goes once the cut is on screen, so nobody can scroll into it.
 */
export function useCutInset(inset: number): Readonly<{ contentInset?: { bottom: number } }> {
  const [shown, setShown] = useState(inset);
  const cut = Platform.OS === "ios" ? inset - shown : 0;
  useEffect(() => {
    if (cut <= 0) { if (cut < 0) setShown(inset); return; }
    // Taken away in the same mount as the cut, it would never have been there.
    return afterMount(() => setShown(inset));
  }, [cut, inset]);
  return cut > 0 ? { contentInset: { bottom: cut } } : {};
}

export type GlidePartView = Readonly<{
  part: GlidePart;
  /**
   * On an `Animated.View` around the part, which carries no other transform. Not named `value`: Reanimated's Babel plugin
   * takes any `.value` in an inline style for a shared value read while rendering, and warned on every render (2026-12-25).
   */
  shift: Animated.Value;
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
  return { part, shift: part.value, fixedStyle: state.fixed === 0 ? {} : { transform: [{ translateY: state.fixed }] }, moving: state.moving, refresh };
}
