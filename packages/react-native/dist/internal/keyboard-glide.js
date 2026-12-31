import { spring } from "@hjmds/design-contracts/foundations";
import { keyboardTransitionDuration } from "@hjmds/design-contracts/components/native-platform";
import { createContext, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Animated, Easing, Platform } from "react-native";
import { useHjmNativeTheme } from "../provider.js";
import { motionCurve } from "./overlay-motion.js";
/**
 * Call it in the event's own listener. iOS sends no duration when the keyboard does not animate. Android reports the
 * keyboard only once it stands.
 */
export function keyboardTimingOf(event) {
    return Platform.OS === "ios" && !(event.duration > 0) ? null : { duration: event.duration, easing: event.easing, at: performance.now() };
}
// iOS reports its keyboard curve only by name. Fitted to the keyboard's top edge in a 60fps capture (2026-12-23, 874pt
// tall screen: 787, 741, 696, 665, 634, 613 ... 545): critically damped, 23/s, squared error 0.0003. Written out instead of
// given to Animated.spring, which can only begin at rest. The event's 250 ms is not this curve's length: after 400 ms 0.1%
// is left, less than half a point of any keyboard.
const iosKeyboardCurve = (ms) => { const x = 0.023 * ms; return 1 - (1 + x) * Math.exp(-x); };
const iosKeyboardLength = 400;
/** Whether the keyboard of that event is still moving. Android's stands from the start. */
export const keyboardUnderWay = (timing) => timing !== null && Platform.OS === "ios"
    && performance.now() - timing.at < (timing.easing === "keyboard" ? iosKeyboardLength : timing.duration);
/** The step of an Animated frame list (TimingAnimation.js). */
const frameTime = 1000 / 60;
/** Made once for everything that starts together, so that nested parts share one place on the curve. */
function keyboardMotion(timing) {
    const now = performance.now();
    return { of: timing, start: (value, toValue, underWay) => {
            // Not setValue: the animated host writes its place back to the committed tree when an animation completes.
            if (timing === null)
                return Animated.timing(value, { toValue, duration: 0, useNativeDriver: true });
            // The keyboard already stands on Android, so this is a short catch-up of ours, not its own curve.
            if (Platform.OS !== "ios")
                return Animated.timing(value, { toValue, duration: keyboardTransitionDuration, easing: motionCurve("enter"), useNativeDriver: true });
            const named = timing.easing === "easeIn" ? Easing.in(Easing.quad) : timing.easing === "easeOut" ? Easing.out(Easing.quad)
                : timing.easing === "easeInEaseOut" ? Easing.inOut(Easing.quad) : Easing.linear;
            const [length, curve] = timing.easing === "keyboard" ? [iosKeyboardLength, iosKeyboardCurve]
                : [timing.duration, (ms) => named(Math.min(1, ms / timing.duration))];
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
/**
 * Where a view stands in the committed layout, or null where the host cannot answer at once. `measureLayout` leaves
 * transforms out, so a place read mid-motion is the layout's own; `measure` would mix the two.
 */
export function measurePlace(ref, within) {
    const node = ref.current;
    const relative = within.current;
    if (!node || !relative || typeof node.measureLayout !== "function")
        return null;
    let frame = null;
    node.measureLayout(relative, (_x, y, _width, height) => { frame = { y, height }; }, () => undefined);
    return frame;
}
class GlidePart {
    value = new Animated.Value(0);
    owner = { predict: () => 0, measure: () => null };
    reducedMotion = false;
    publish = () => undefined;
    frame = null;
    state = { fixed: 0, moving: false };
    /** Where `value` is, or is on its way to. */
    aim = 0;
    running = false;
    absorbed = true;
    /** `fixed` before it was set for a layout that is still to be committed; null when nothing is foretold. */
    unforeseen = null;
    run = 0;
    motion = null;
    update(next) {
        const state = { ...this.state, ...next };
        if (state.fixed === this.state.fixed && state.moving === this.state.moving)
            return;
        this.state = state;
        this.publish(state);
    }
    refresh() { this.frame = this.owner.measure() ?? this.frame; }
    /** Call in the batch that changes the layout: the offset that keeps this part where it is seen goes into that commit. */
    foresee(from, to) {
        if (this.frame === null)
            return;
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
    forget(changed) {
        if (this.unforeseen === null)
            return;
        const fixed = this.unforeseen;
        this.unforeseen = null;
        if (!changed || Math.abs(this.state.fixed + this.aim) >= 0.01)
            this.update({ fixed });
    }
    start(toValue, motion, onEnd) {
        const run = ++this.run;
        const underWay = this.running && motion.of !== null && this.motion === motion.of;
        this.aim = toValue;
        this.running = true;
        this.motion = motion.of;
        // A replaced or stopped animation also reports its end; only the last one started speaks for the part.
        motion.start(this.value, toValue, underWay).start(() => { if (run !== this.run)
            return; this.running = false; onEnd(); });
    }
    /** Moves the part `net` away from its place in the present layout. */
    go(net, motion, onEnd) {
        const toValue = net - this.state.fixed;
        const absorbed = this.absorbed;
        this.absorbed = true;
        if (Math.abs(toValue - this.aim) < 0.01)
            return;
        if (absorbed)
            this.update({ moving: true });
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
/**
 * Provided by whatever provides KeyboardAvoidanceContext, and read only where that is true: a region or an overlay turns
 * the latter off, which ends this one too.
 */
export const KeyboardGlideContext = createContext(null);
class GlideEngine {
    parts = new Set();
    /** Runs with every motion, so the cut also waits for the keyboard where no part of the layout moves. */
    clock = new GlidePart();
    goal;
    layout;
    /** Counts the events `meet` was told of. */
    events = 0;
    /** The event `goal` was taken from ahead of its render. */
    ahead = 0;
    timing = null;
    held = () => false;
    room = (from, to) => to.inset - from.inset;
    commit = () => undefined;
    leaving = false;
    placed;
    starting = false;
    /** The layout has left the screen. Its parts leave after it, and each one asks whether the rise is over. */
    gone = false;
    constructor(lift, viewport) {
        this.goal = lift;
        this.layout = lift;
        this.placed = { layout: lift, viewport, held: false };
        this.clock.reset(lift.inset);
    }
    scope = {
        add: part => {
            this.parts.add(part);
            part.refresh();
            // Mounted while the keyboard is on its way: join the motion instead of jumping at the cut.
            if (this.rising && !this.held())
                part.go(part.owner.predict(this.layout, this.goal), keyboardMotion(this.timing), this.finish);
            return () => { this.parts.delete(part); part.reset(); this.finish(); };
        },
        roomLost: (from, to) => this.room(from, to),
        held: () => this.held(),
    };
    get rising() { return this.goal.inset > this.layout.inset; }
    get reducedMotion() { for (const part of this.parts)
        if (part.reducedMotion)
            return true; return false; }
    /**
     * The keyboard event, ahead of the render it asks for. Only what leaves the layout alone can start here; a fall makes
     * the layout grow back, which is the render's to do (it only gets its offsets from here), and so is all that goes
     * without motion.
     */
    meet = (lift, timing) => {
        const event = ++this.events;
        if (this.held() || sameLift(lift, this.goal))
            return event;
        if (timing === null || this.reducedMotion || this.parts.size === 0)
            return event;
        if (lift.inset < this.layout.inset) {
            for (const part of this.parts)
                part.foresee(this.layout, lift);
            return event;
        }
        this.goal = lift;
        this.timing = timing;
        this.ahead = event;
        this.settle(false);
        return event;
    };
    settle(instant) {
        if (this.held())
            return;
        for (const part of this.parts)
            part.refresh();
        const motion = this.leaving && !this.reducedMotion
            ? { of: null, start: (value, toValue) => Animated.spring(value, { toValue, ...spring.sheet, useNativeDriver: true }) }
            : keyboardMotion(instant ? null : this.timing);
        this.leaving = false;
        this.starting = true;
        this.clock.go(this.goal.inset, motion, this.finish);
        for (const part of this.parts)
            part.go(this.rising ? part.owner.predict(this.layout, this.goal) : 0, motion, this.finish);
        this.starting = false;
        this.finish();
    }
    /** Everything stands where the new layout will put it: cut the layout. A held surface waits for its release. */
    finish = () => {
        if (this.gone || this.starting || this.clock.running || this.held())
            return;
        for (const part of this.parts)
            if (part.running)
                return;
        for (const part of this.parts)
            part.update({ moving: false });
        if (!this.rising)
            return;
        for (const part of this.parts)
            part.foresee(this.layout, this.goal);
        this.commit(this.goal);
    };
    /** Offset still to travel for `part` to pass the edge the keyboard lifted it from. */
    distanceOut(part) { return this.layout.inset - part.state.fixed - part.aim; }
    leave(part, motion) {
        this.leaving = true;
        part.start(this.layout.inset - part.state.fixed, { of: null, start: motion }, () => undefined);
    }
    reset() {
        this.leaving = false;
        this.clock.reset(this.layout.inset);
        for (const part of this.parts)
            part.reset();
        this.settle(true);
    }
    halt() { this.clock.halt(); for (const part of this.parts)
        part.halt(); }
}
const sameLift = (a, b) => a.inset === b.inset && a.docked === b.docked;
const neverHeld = () => false;
/**
 * The layout that meets the keyboard owns one of these; the parts it moves register with `useGlidePart`.
 * `held` keeps the keyboard's changes away from the surface (a finger holds it, or it is closing). It is a function read
 * when an event or a completion arrives, because either can come before a render has seen the change.
 * `event` is what `meet` answered for the event `target` comes from, 0 before the first.
 * `viewport` is the height of the owner's layer: a window resized for the keyboard moves the surface by layout alone,
 * which a held surface must not follow either.
 */
export function useKeyboardGlide({ target, timing, event, viewport = 0, held = neverHeld, roomLost }) {
    const [engine] = useState(() => new GlideEngine(target, viewport));
    const [layout, setLayout] = useState(target);
    engine.held = held;
    engine.commit = setLayout;
    if (roomLost)
        engine.room = roomLost;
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
    if (next !== layout)
        setLayout(next);
    engine.layout = next;
    useLayoutEffect(() => {
        const { placed } = engine;
        engine.placed = { layout: next, viewport, held: isHeld };
        const changed = placed.layout !== next;
        const absorbs = changed ? !instant : isHeld && placed.viewport !== viewport;
        for (const part of engine.parts)
            if (absorbs)
                part.absorb();
            else
                part.forget(changed);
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
        pending: (measured) => engine.rising ? measured(engine.layout, engine.goal) : 0,
        distanceOut: (part) => engine.distanceOut(part),
        leave: (part, motion) => engine.leave(part, motion),
        reset: () => engine.reset(),
    }));
    return { ...api, layout: next, goal, rising: goal.inset > next.inset };
}
/**
 * Runs `then` once the layout committed last is on screen. A native animation reports back from the main thread, which has
 * mounted that layout by then. What JavaScript sends by itself can reach it together with the layout, or on Android ahead
 * of it. Call it from an effect; the answer takes it back.
 */
export function afterMount(then) {
    const passed = Animated.timing(new Animated.Value(0), { toValue: 1, duration: 0, useNativeDriver: true });
    const task = setTimeout(() => passed.start(({ finished }) => { if (finished)
        then(); }), 0);
    return () => { clearTimeout(task); passed.stop(); };
}
/**
 * `contentInset` for a scroller whose content fills it (`flexGrow`) and is cut by `inset`. iOS applies one commit as props,
 * content size, frame: the content shrinks to its own height while the scroller is still tall, has nowhere to scroll, and
 * UIKit takes the offset back to 0. The reveal had already been answered by then, and the focused field stayed behind the
 * footer (2026-12-26 Spint letter, React Native 0.88). Room at the end, given with the props of that commit, keeps the
 * offset; it goes once the cut is on screen, so nobody can scroll into it.
 */
export function useCutInset(inset) {
    const [shown, setShown] = useState(inset);
    const cut = Platform.OS === "ios" ? inset - shown : 0;
    useEffect(() => {
        if (cut <= 0) {
            if (cut < 0)
                setShown(inset);
            return;
        }
        // Taken away in the same mount as the cut, it would never have been there.
        return afterMount(() => setShown(inset));
    }, [cut, inset]);
    return cut > 0 ? { contentInset: { bottom: cut } } : {};
}
/** For a body that keeps its place under the rising keyboard and is cut once the keyboard covers what it loses. */
export const stillPart = { predict: () => 0, measure: () => null };
/** One thing the keyboard moves. `scope` null leaves it in place. */
export function useGlidePart(scope, owner) {
    const { environment } = useHjmNativeTheme();
    const [part] = useState(() => new GlidePart());
    const [state, setState] = useState(part.state);
    part.owner = owner;
    part.reducedMotion = environment.reducedMotion;
    part.publish = setState;
    useLayoutEffect(() => scope?.add(part), [part, scope]);
    // A held part's place is the one it had when it was caught: a window growing under it reports the new one to onLayout
    // before the commit that has to be compared with the old one.
    const refresh = useCallback(() => { if (!scope?.held())
        part.refresh(); }, [part, scope]);
    return { part, shift: part.value, fixedStyle: state.fixed === 0 ? {} : { transform: [{ translateY: state.fixed }] }, moving: state.moving, refresh };
}
//# sourceMappingURL=keyboard-glide.js.map