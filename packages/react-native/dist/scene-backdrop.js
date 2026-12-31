import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { resolveSceneBackdrop, sceneBackdropRecipe } from "@hjmds/design-contracts/components/scene-backdrop";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { Component, useEffect, useMemo, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from "react-native-reanimated";
import { useHjmNativeTheme } from "./provider.js";
/** SceneBackdrop (beta): a slow scene behind content, on the theme's own ground. One a screen; never in list rows. */
export function SceneBackdrop({ scene, strength, color, children, visible = true, style }) {
    const { palette } = useHjmNativeTheme();
    const resolved = resolveSceneBackdrop({ scene, strength, color });
    return _jsxs(View, { style: [{ overflow: "hidden", backgroundColor: palette.theme.bg }, style], children: [_jsx(DecorationBoundary, { children: _jsx(Scene, { shader: resolved.shader, strength: resolved.strength, color: resolveColorReference(resolved.color, palette), visible: visible }) }, scene), children] });
}
// A GPU that refuses the shader costs the picture, not the product's content.
class DecorationBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() { return this.state.failed ? null : this.props.children; }
}
function Scene({ shader, strength, color, visible }) {
    const { environment } = useHjmNativeTheme();
    const osReduced = useReducedMotion();
    const [foreground, setForeground] = useState(AppState.currentState !== "background");
    const [size, setSize] = useState({ width: 0, height: 0 });
    const source = useMemo(() => {
        const effect = Skia.RuntimeEffect.Make(shader);
        if (!effect)
            throw new Error("SceneBackdrop shader did not compile");
        return effect;
    }, [shader]);
    const time = useSharedValue(sceneBackdropRecipe.stillTime);
    const period = sceneBackdropRecipe.period;
    const clock = useFrameCallback(({ timeSincePreviousFrame }) => {
        "worklet";
        time.value = (time.value + (timeSincePreviousFrame ?? 0) / 1000) % period;
    }, false);
    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
        return () => subscription.remove();
    }, []);
    const moving = visible && foreground && !osReduced && !environment.reducedMotion;
    useEffect(() => { clock.setActive(moving); return () => clock.setActive(false); }, [clock, moving]);
    const ink = useMemo(() => [...Skia.Color(color)].slice(0, 3), [color]);
    const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], t: time.value, color: ink, strength }), [ink, size, strength, time]);
    return _jsx(View, { pointerEvents: "none", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: StyleSheet.absoluteFill, onLayout: ({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height }), children: _jsx(Canvas, { style: StyleSheet.absoluteFill, children: _jsx(Fill, { children: _jsx(Shader, { source: source, uniforms: uniforms }) }) }) });
}
//# sourceMappingURL=scene-backdrop.js.map