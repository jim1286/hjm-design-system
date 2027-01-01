import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { advanceSceneTime, sceneBackdropRecipe, sceneFrameDue } from "@hjmds/design-contracts/components/scene-backdrop";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useHjmNativeTheme } from "../provider.js";
/** Ground, clock and stopping rules shared by the named scenes and a product's own. No Skia here. */
export function SceneHost({ children, style, ...layer }) {
    const { palette } = useHjmNativeTheme();
    return _jsxs(View, { style: [{ overflow: "hidden", backgroundColor: palette.theme.bg }, style], children: [_jsx(SceneLayer, { ...layer }), children] });
}
function SceneLayer({ draw, visible = true, paused = false, lowPower = false, stillTime = sceneBackdropRecipe.stillTime, frameIntervalMs = 0, accessibilityLabel }) {
    const { environment } = useHjmNativeTheme();
    const osReduced = useReducedMotion();
    const [foreground, setForeground] = useState(AppState.currentState !== "background");
    const [size, setSize] = useState({ width: 0, height: 0 });
    const time = useSharedValue(stillTime);
    const last = useSharedValue(0);
    const clock = useFrameCallback(({ timestamp }) => {
        "worklet";
        const passed = timestamp - last.value;
        if (!sceneFrameDue(passed, frameIntervalMs))
            return;
        time.value = advanceSceneTime(time.value, passed, frameIntervalMs);
        last.value = timestamp;
    }, false);
    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
        return () => subscription.remove();
    }, []);
    const reduced = osReduced || environment.reducedMotion;
    const moving = visible && !paused && !lowPower && foreground && !reduced;
    useEffect(() => { clock.setActive(moving); return () => clock.setActive(false); }, [clock, moving]);
    const named = accessibilityLabel !== undefined && accessibilityLabel.trim() !== "";
    return _jsx(View, { pointerEvents: "none", style: StyleSheet.absoluteFill, ...(named ? { accessible: true, accessibilityRole: "image", accessibilityLabel }
            : { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" }), onLayout: ({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height }), children: draw({ time, moving, size }, reduced) });
}
/** A scene that cannot be drawn costs the picture, not the product's content. */
export class SceneBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() { return this.state.failed ? null : this.props.children; }
}
/** Lays its children out at `1 / by` of `size` and enlarges them back over it. */
export function SceneScale({ by, size, children }) {
    if (by === 1)
        return _jsx(_Fragment, { children: children });
    return _jsx(View, { style: { position: "absolute", left: 0, top: 0, width: size.width / by, height: size.height / by, transformOrigin: "top left", transform: [{ scale: by }] }, children: children });
}
/** The product's scene. A new `sceneKey` fades the next one in over the last, which stays solid beneath it: fading both would show the ground. */
export function ProductScene({ render, sceneKey, resolutionScale, reduced, clock }) {
    const last = useRef(render);
    const [shown, setShown] = useState({ key: sceneKey, serial: 0, fades: false, leaving: null });
    if (shown.key !== sceneKey)
        setShown({ key: sceneKey, serial: shown.serial + 1, fades: !reduced,
            leaving: reduced ? null : { serial: shown.serial, fades: shown.fades, render: last.current } });
    useEffect(() => { last.current = render; });
    const settle = useCallback((serial) => setShown((now) => now.serial === serial ? { ...now, leaving: null } : now), []);
    const size = resolutionScale === 1 ? clock.size : { width: clock.size.width / resolutionScale, height: clock.size.height / resolutionScale };
    const layers = [...(shown.leaving ? [shown.leaving] : []), { serial: shown.serial, fades: shown.fades, render }];
    return _jsx(_Fragment, { children: layers.map((layer) => _jsx(SceneFade, { serial: layer.serial, fades: layer.fades, onShown: settle, children: _jsx(SceneBoundary, { children: _jsx(SceneScale, { by: resolutionScale, size: clock.size, children: _jsx(Drawing, { render: layer.render, clock: { ...clock, size } }) }) }) }, layer.serial)) });
}
// Called from a component of its own, so that the boundary above catches what the product throws.
function Drawing({ render, clock }) { return _jsx(_Fragment, { children: render(clock) }); }
function SceneFade({ serial, fades, onShown, children }) {
    const opacity = useSharedValue(fades ? 0 : 1);
    useEffect(() => {
        if (!fades)
            return;
        opacity.value = withTiming(1, { duration: sceneBackdropRecipe.crossfade }, (finished) => {
            "worklet";
            if (finished)
                scheduleOnRN(onShown, serial);
        });
    }, [fades, onShown, opacity, serial]);
    const fading = useAnimatedStyle(() => ({ opacity: opacity.value }));
    return _jsx(Animated.View, { style: [StyleSheet.absoluteFill, fading], children: children });
}
//# sourceMappingURL=scene-host.js.map