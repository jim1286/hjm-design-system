import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, AppState, BackHandler, Pressable, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { resolveSceneScript, sceneBeatsBetween, scriptedSceneRecipe } from "@hjmds/design-contracts/components/scripted-scene";
import { useHjmNativeTheme } from "./provider.js";
export { sceneBump, sceneOvershoot, sceneSeg } from "@hjmds/design-contracts/components/scripted-scene";
/**
 * The clock of a moment played once (beta). `ScriptedScene` adds the placement, the touch to skip and the announcement;
 * use the hook alone when the scene is part of a screen that owns those.
 */
export function useSceneClock({ durationMs, beats, active = true, leaveMs = 0, holdMs = scriptedSceneRecipe.holdMs, onCue, reducedCue, onDone, }) {
    const { environment } = useHjmNativeTheme();
    // Reanimated ends a timing at once when the OS asks for less motion, whatever the provider says, so either one counts.
    const osReduced = useReducedMotion();
    const [{ script, reduced }] = useState(() => ({ script: resolveSceneScript({ durationMs, beats }), reduced: osReduced || environment.reducedMotion }));
    const t = useSharedValue(reduced ? script.durationMs : 0);
    const leave = useSharedValue(0);
    const cueing = useSharedValue(false);
    const passed = useSharedValue(-1);
    const latest = useRef({ onCue, onDone });
    latest.current = { onCue, onDone };
    const state = useRef({ left: false, done: false, cued: false });
    const [leaving, setLeaving] = useState(false);
    const [foreground, setForeground] = useState(AppState.currentState !== "background");
    const done = useCallback(() => {
        if (state.current.done)
            return;
        state.current.done = true;
        latest.current.onDone?.();
    }, []);
    const skip = useCallback(() => {
        if (state.current.left)
            return;
        state.current.left = true;
        cueing.value = false;
        setLeaving(true);
        if (reduced || leaveMs <= 0) {
            done();
            return;
        }
        leave.value = withTiming(1, { duration: leaveMs, easing: Easing.in(Easing.quad) }, (finished) => {
            "worklet";
            if (finished)
                scheduleOnRN(done);
        });
    }, [cueing, done, leave, leaveMs, reduced]);
    // A cue already on its way to the JS thread when the scene is skipped is dropped here.
    const cue = useCallback((name) => { if (!state.current.left)
        latest.current.onCue?.(name); }, []);
    useEffect(() => {
        const subscription = AppState.addEventListener("change", (next) => setForeground(next === "active"));
        return () => subscription.remove();
    }, []);
    const running = active && foreground;
    useEffect(() => {
        if (!running)
            return;
        if (reduced) {
            if (state.current.left)
                return;
            if (!state.current.cued) {
                state.current.cued = true;
                if (reducedCue !== undefined)
                    cue(reducedCue);
            }
            const timer = setTimeout(skip, holdMs);
            return () => clearTimeout(timer);
        }
        if (!state.current.left)
            cueing.value = true;
        // A timing counts wall-clock time, so one left running would come back from the background at its end. It is stopped
        // there and a new one carries on from the same place.
        t.value = withTiming(script.durationMs, { duration: Math.max(0, script.durationMs - t.value), easing: Easing.linear });
        return () => cancelAnimation(t);
        // `reducedCue` and `holdMs` are read at the start; a new value must not restart the hold.
    }, [cue, cueing, reduced, running, script, skip, t]);
    useAnimatedReaction(() => t.value, (now) => {
        if (!cueing.value)
            return;
        for (const name of sceneBeatsBetween(script, passed.value, now))
            scheduleOnRN(cue, name);
        passed.value = now;
        // After the cues of the same frame, so a beat at the very end is heard before the scene leaves.
        if (now >= script.durationMs) {
            cueing.value = false;
            scheduleOnRN(skip);
        }
    });
    return useMemo(() => ({ t, leave, reduced, skip, leaving }), [t, leave, reduced, skip, leaving]);
}
/**
 * ScriptedScene (beta): a moment of the product played once, such as a pass being printed or a letter opened. HJM keeps the
 * clock, the cues, the touch to skip, the way out, reduced motion and the announcement; the product draws everything.
 * For the app's launch use LaunchScene, which takes over from the system splash and waits for the app.
 */
export function ScriptedScene({ placement = "overlay", announcement, skipLabel, ground, beforeReveal, children, layoutStyle, onDone, ...clock }) {
    const overlay = placement === "overlay";
    const cover = useSharedValue(overlay ? 0 : 1);
    const [gone, setGone] = useState(false);
    const latest = useRef({ beforeReveal, onDone, announcement });
    latest.current = { beforeReveal, onDone, announcement };
    const coverMs = useRef(scriptedSceneRecipe.coverMs);
    const finish = useCallback(() => { setGone(true); latest.current.onDone?.(); }, []);
    const revealing = useRef(false);
    const reveal = useCallback(() => {
        revealing.current = true;
        if (!overlay) {
            finish();
            return;
        }
        // Opacity is what reduced motion keeps, so Reanimated must not cut it short.
        cover.value = withTiming(0, { duration: coverMs.current, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (finished) => {
            "worklet";
            if (finished)
                scheduleOnRN(finish);
        });
    }, [cover, finish, overlay]);
    const left = useCallback(() => {
        const wait = latest.current.beforeReveal;
        if (!wait) {
            reveal();
            return;
        }
        let resumed = false;
        wait(() => { if (!resumed) {
            resumed = true;
            reveal();
        } });
    }, [reveal]);
    const scene = useSceneClock({ ...clock, onDone: left });
    const { skip, t, leave, reduced } = scene;
    coverMs.current = reduced ? scriptedSceneRecipe.reducedCoverMs : scriptedSceneRecipe.coverMs;
    const pictureClock = useMemo(() => ({ t, leave, reduced }), [t, leave, reduced]);
    useEffect(() => {
        AccessibilityInfo.announceForAccessibility(latest.current.announcement);
        // A picture that throws in its first render has already sent the scene away; covering now would cancel that.
        if (overlay && !revealing.current)
            cover.value = withTiming(1, { duration: coverMs.current, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
        // Once: a scene is mounted for one playing.
    }, []);
    const skippable = skipLabel !== undefined;
    useEffect(() => {
        if (!overlay || gone)
            return;
        // Android's back button must not leave the covered screen while the scene stands over it.
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => { if (skippable)
            skip(); return true; });
        return () => subscription.remove();
    }, [gone, overlay, skip, skippable]);
    const shell = useAnimatedStyle(() => ({ opacity: cover.value }));
    if (overlay && gone)
        return null;
    return _jsxs(Animated.View, { accessibilityViewIsModal: overlay, style: [overlay ? StyleSheet.absoluteFill : layoutStyle, shell], children: [overlay && ground !== undefined ? _jsx(View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { backgroundColor: ground }] }) : null, _jsx(Pressable, { style: StyleSheet.absoluteFill, ...(skippable ? { onPress: skip } : {}), accessibilityRole: skippable ? "button" : "text", accessibilityLabel: skippable ? `${announcement}. ${skipLabel}` : announcement }), _jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: overlay ? styles.stage : undefined, children: _jsx(PictureBoundary, { onFail: skip, children: _jsx(Picture, { draw: children, clock: pictureClock }) }) })] });
}
function Picture({ draw, clock }) {
    return _jsx(_Fragment, { children: draw(clock) });
}
/** A picture that throws costs the moment, not the screen under it: the scene leaves and `onDone` still comes. */
class PictureBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch() { this.props.onFail(); }
    render() { return this.state.failed ? null : this.props.children; }
}
const styles = StyleSheet.create({
    stage: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
});
//# sourceMappingURL=scripted-scene.js.map