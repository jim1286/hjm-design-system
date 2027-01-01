import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { contentTransitionMotion, resolveContentTransition, resolveRevealFrames, resolveRevealIntervals, resolveStampTransition, revealTextMotion, stampTransition } from "@hjmds/design-contracts/content-transition";
import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, AppState, Easing, View } from "react-native";
import { easing, motion as timing, spacing, stagger } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "./provider.js";
import { Text } from "./primitives.js";
import { settleValue } from "./internal/settle-value.js";
export function ContentTransition({ stateKey, children, motion: preference = "system", preset: suppliedPreset, travelDirection = "forward", animateHeight = false, enterOnMount = false, stamp, onLand }) {
    const { environment, designProfile } = useHjmNativeTheme();
    const stamping = suppliedPreset === "stamp";
    const preset = stamping ? "fade" : suppliedPreset ?? designProfile?.interactions.contentTransition ?? "fade";
    const falling = stamping ? resolveStampTransition(stamp) : null;
    const landing = useRef({ falling, onLand, due: false });
    landing.current = { falling, onLand, due: landing.current.due };
    const from = resolveContentTransition(preset, environment.direction, travelDirection);
    // An entrance starts at its first frame, so nothing is written on mount.
    const [opacity] = useState(() => new Animated.Value(enterOnMount && !environment.reducedMotion && preference !== "none" ? 0 : 1));
    const height = useRef(new Animated.Value(0)).current;
    const targetHeight = useRef(null);
    const [measured, setMeasured] = useState(false);
    const heightEnabled = animateHeight && !environment.reducedMotion && preference !== "none";
    useEffect(() => {
        const settle = () => { height.stopAnimation(); if (targetHeight.current !== null)
            settleValue(height, targetHeight.current); };
        if (!heightEnabled) {
            settle();
            return;
        }
        const sub = AppState.addEventListener("change", state => { if (state !== "active")
            settle(); });
        return () => { sub.remove(); settle(); };
    }, [height, heightEnabled]);
    const measureHeight = (event) => {
        const next = event.nativeEvent.layout.height;
        if (next === targetHeight.current)
            return;
        const firstMeasurement = targetHeight.current === null;
        targetHeight.current = next;
        setMeasured(true);
        height.stopAnimation();
        if (firstMeasurement || !heightEnabled || AppState.currentState !== "active") {
            height.setValue(next);
            return;
        }
        // Height is a layout property, so this opt-in uses the JS driver. The
        // opacity/transform path stays on the native driver and inputs stay unique.
        Animated.timing(height, { toValue: next, duration: timing.normal, easing: Easing.bezier(...easing.enter), useNativeDriver: false }).start();
    };
    const previous = useRef(null);
    useEffect(() => {
        opacity.stopAnimation();
        const land = () => { if (landing.current.due) {
            landing.current.due = false;
            landing.current.onLand?.();
        } };
        // A new data row can opt in without using a timer or changing an existing row's key.
        const changed = previous.current === null ? enterOnMount : previous.current !== stateKey;
        previous.current = stateKey;
        const down = landing.current.falling;
        if (changed)
            landing.current.due = down !== null;
        if (!changed || environment.reducedMotion || preference === "none" || AppState.currentState !== "active") {
            settleValue(opacity, 1);
            land();
            return;
        }
        settleValue(opacity, 0);
        // RN's implicit easing differs from Web. Translate the shared curve instead
        // of introducing another engine for a single opacity/transform transition.
        const animation = Animated.timing(opacity, down
            ? { toValue: 1, duration: stampTransition.duration, delay: down.delayMs, easing: Easing.bezier(...easing[stampTransition.easing]), useNativeDriver: true }
            : { toValue: 1, duration: timing.normal, easing: Easing.bezier(...easing.enter), useNativeDriver: true });
        if (down)
            animation.start(({ finished }) => { if (finished)
                land(); });
        else
            animation.start();
        const sub = AppState.addEventListener("change", state => { if (state !== "active") {
            animation.stop();
            opacity.setValue(1);
            land();
        } });
        return () => { animation.stop(); sub.remove(); };
        // A new preset/direction mid-flight must settle the current content rather
        // than bend an already running transform onto a different path.
    }, [stateKey, opacity, environment.reducedMotion, environment.direction, preference, preset, stamping, enterOnMount, travelDirection]);
    // A stamp hugs its content to turn about its own middle: in a full-width box a short mark swung in from outside the screen.
    // Keep only the current subtree; exit copies could remain touchable or spoken.
    return _jsx(Animated.View, { style: heightEnabled && measured ? { height, overflow: "hidden" } : undefined, children: _jsx(View, { onLayout: animateHeight ? measureHeight : undefined, children: _jsx(Animated.View, { style: falling
                    ? { alignSelf: "flex-start", opacity: opacity.interpolate({ inputRange: [0, stampTransition.solidAt, 1], outputRange: [0, 1, 1] }), transform: [{ scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [falling.fromScale, 1] }) }, { rotate: opacity.interpolate({ inputRange: [0, 1], outputRange: [`${falling.tiltDeg}deg`, "0deg"] }) }] }
                    : { opacity, transform: [{ translateX: opacity.interpolate({ inputRange: [0, 1], outputRange: [from.translateX, 0] }) }, { translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [from.translateY, 0] }) }, { scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [from.scale, 1] }) }] }, children: children }) }) });
}
export function TextTransition({ text, motion: preference, preset }) {
    return _jsx(ContentTransition, { stateKey: text, ...(preset ? { preset } : {}), ...(preference ? { motion: preference } : {}), children: _jsx(Text, { children: text }) });
}
/**
 * Screen sections entering in order, once, when the group mounts: each direct child fades in and rises
 * `stagger.distance` over `motion.normal` with the enter curve, `stagger.step` ms after the previous, the delay capped at
 * the `stagger.maxSteps`-th child. Children added or re-rendered later appear without motion: a list row, content that
 * scrolls in or a tab revisited must not replay it (motion.md frequency rule). Reduced motion fades all children
 * together without travel; an inactive app shows the end state. No blur on Native: RN's `filter` blur is Android-only.
 */
export function EnterStagger({ children, motion: preference = "system", gap, layoutStyle }) {
    const { environment } = useHjmNativeTheme();
    const items = Children.toArray(children);
    // The children present at mount, each with its own progress; decided once so later renders never replay.
    const [{ play, entering }] = useState(() => {
        const play = preference !== "none" && AppState.currentState === "active";
        return { play, entering: new Map(items.map((child) => [isValidElement(child) ? child.key : null, new Animated.Value(play ? 0 : 1)])) };
    });
    const reduced = useRef(environment.reducedMotion);
    useEffect(() => {
        if (!play)
            return;
        const values = [...entering.values()];
        const animations = values.map((value, index) => Animated.timing(value, {
            toValue: 1,
            duration: timing.normal,
            delay: reduced.current ? 0 : Math.min(index, stagger.maxSteps - 1) * stagger.step,
            easing: Easing.bezier(...easing.enter),
            useNativeDriver: true,
        }));
        const group = Animated.parallel(animations);
        group.start();
        const settle = () => { group.stop(); for (const value of values)
            value.setValue(1); };
        const subscription = AppState.addEventListener("change", (state) => { if (state !== "active")
            settle(); });
        return () => { subscription.remove(); settle(); };
        // Mount only: the entrance is never replayed.
    }, []);
    return (_jsx(View, { style: [gap === undefined ? null : { gap: spacing[gap] }, layoutStyle], children: items.map((child, index) => {
            const key = isValidElement(child) ? child.key : index;
            const progress = isValidElement(child) ? entering.get(child.key) : undefined;
            if (!progress)
                return _jsx(View, { children: child }, key);
            const rise = reduced.current ? 0 : stagger.distance;
            return (_jsx(Animated.View, { style: { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] }, children: child }, key));
        }) }));
}
/**
 * A glyph swapped when its state changes (copy → check, play ↔ pause): inside a box the size of the current glyph, the
 * old one fades and shrinks to `contentTransitionMotion.icon` while the new one fades and grows from it, both over
 * `motion.fast`. Unlike ContentTransition the old glyph stays for those 120ms: a glyph is not a press target and is
 * hidden from assistive tech (the button's label names it), so the reasons ContentTransition keeps no exit copy do not
 * apply. Reduced motion swaps at once. The product decides when to swap back through `stateKey`.
 */
export function IconTransition({ stateKey, children, motion: preference = "system" }) {
    const { environment } = useHjmNativeTheme();
    const enter = useRef(new Animated.Value(1)).current;
    const exit = useRef(new Animated.Value(0)).current;
    const [previous, setPrevious] = useState(null);
    const shown = useRef({ key: stateKey, node: children });
    const running = useRef(null);
    // Before paint, so the new glyph never shows a frame at full size without the old one fading out.
    useLayoutEffect(() => {
        const old = shown.current;
        if (old.key === stateKey)
            return;
        running.current?.stop();
        if (environment.reducedMotion || preference === "none" || AppState.currentState !== "active") {
            enter.setValue(1);
            exit.setValue(0);
            setPrevious(null);
            return;
        }
        setPrevious(old);
        enter.setValue(0);
        exit.setValue(1);
        const curve = { duration: timing.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true };
        const animation = Animated.parallel([Animated.timing(enter, { toValue: 1, ...curve }), Animated.timing(exit, { toValue: 0, ...curve })]);
        running.current = animation;
        animation.start(({ finished }) => { if (finished)
            setPrevious((current) => (current?.key === old.key ? null : current)); });
    }, [stateKey]);
    // Track what is on screen after the swap check above has read the previous glyph.
    useLayoutEffect(() => { shown.current = { key: stateKey, node: children }; });
    useEffect(() => () => running.current?.stop(), []);
    const scale = (value) => value.interpolate({ inputRange: [0, 1], outputRange: [contentTransitionMotion.icon, 1] });
    return (_jsxs(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: [_jsx(Animated.View, { style: { opacity: enter, transform: [{ scale: scale(enter) }] }, children: children }), previous ? (_jsx(Animated.View, { pointerEvents: "none", style: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", opacity: exit, transform: [{ scale: scale(exit) }] }, children: previous.node })) : null] }));
}
/**
 * A drawn result revealed in place (2026-12-13 Utilverse round 17): candidate texts flicker, slowing from 40 to 120ms a
 * frame (`revealTextMotion`, `resolveRevealIntervals`), then `value` lands and settles from
 * `contentTransitionMotion.scale` over `motion.fast` with the enter curve. Hidden copies of every text reserve the widest
 * width so the slot never reflows. Assistive tech reads `value` only; announcing it is the product's (as with
 * TextTransition). Reduced motion, `motion="none"` and an inactive app land at once.
 */
export function RevealText({ value, candidates, revealKey, revealOnMount = false, motion: preference = "system", variant, align = "start", onSettle, layoutStyle }) {
    const { environment } = useHjmNativeTheme();
    const frames = resolveRevealFrames(candidates, value);
    const [frame, setFrame] = useState(null);
    const settle = useRef(new Animated.Value(1)).current;
    const played = useRef(revealOnMount ? null : revealKey);
    const latest = useRef({ frames, onSettle });
    latest.current = { frames, onSettle };
    useLayoutEffect(() => {
        if (played.current === revealKey)
            return;
        played.current = revealKey;
        const timers = [];
        let landing = null;
        const land = (animate) => {
            for (const timer of timers.splice(0))
                clearTimeout(timer);
            setFrame(null);
            if (animate) {
                settle.setValue(0);
                landing = Animated.timing(settle, { toValue: 1, duration: revealTextMotion.settleMs, easing: Easing.bezier(...easing.enter), useNativeDriver: true });
                landing.start();
            }
            else {
                settleValue(settle, 1);
            }
            latest.current.onSettle?.();
        };
        const { frames: sequence } = latest.current;
        if (environment.reducedMotion || preference === "none" || AppState.currentState !== "active" || sequence.length === 0) {
            land(false);
            return;
        }
        const intervals = resolveRevealIntervals(sequence.length);
        setFrame(sequence[0]);
        let at = 0;
        sequence.forEach((_, index) => {
            at += intervals[index];
            timers.push(setTimeout(() => (index + 1 < sequence.length ? setFrame(sequence[index + 1]) : land(true)), at));
        });
        // Leaving the app lands the result: timers do not run in the background and the flicker has no end state there.
        const subscription = AppState.addEventListener("change", (state) => { if (state !== "active" && timers.length > 0)
            land(false); });
        return () => {
            subscription.remove();
            for (const timer of timers.splice(0))
                clearTimeout(timer);
            landing?.stop();
            settle.setValue(1);
        };
    }, [revealKey]);
    const textAlign = align === "center" ? "center" : undefined;
    const scale = settle.interpolate({ inputRange: [0, 1], outputRange: [contentTransitionMotion.scale, 1] });
    return (_jsxs(View, { accessible: true, accessibilityRole: "text", accessibilityLabel: value, style: layoutStyle, children: [_jsx(Animated.View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { transform: [{ scale }] }, children: _jsx(Text, { ...(variant ? { variant } : {}), align: textAlign, children: frame ?? value }) }), [...new Set([value, ...candidates])].map((text) => (_jsx(Text, { ...(variant ? { variant } : {}), accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { height: 0, opacity: 0 }, children: text }, text)))] }));
}
//# sourceMappingURL=content-transition.js.map