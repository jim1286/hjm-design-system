import { jsx as _jsx } from "react/jsx-runtime";
import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { resolveSceneBackdrop } from "@hjmds/design-contracts/components/scene-backdrop";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useDerivedValue } from "react-native-reanimated";
import { SceneBoundary, SceneHost, SceneScale } from "./internal/scene-host.js";
import { useHjmNativeTheme } from "./provider.js";
import { SceneBackdropCore } from "./scene-backdrop-core.js";
/**
 * SceneBackdrop (beta): a slow scene behind content, on the theme's own ground. One a screen; never in list rows. Chosen by
 * name with `scene`, or drawn by the product with `renderScene`, which ./scene-backdrop-core offers without Skia.
 */
export function SceneBackdrop(props) {
    return props.renderScene === undefined ? _jsx(NamedSceneBackdrop, { ...props }) : _jsx(SceneBackdropCore, { ...props });
}
function NamedSceneBackdrop({ scene, strength, color, resolutionScale = 1, ...host }) {
    const { palette } = useHjmNativeTheme();
    const resolved = resolveSceneBackdrop({ scene, strength, color });
    return _jsx(SceneHost, { ...host, draw: (clock) => _jsx(SceneBoundary, { children: _jsx(NamedScene, { shader: resolved.shader, strength: resolved.strength, color: resolveColorReference(resolved.color, palette), resolutionScale: resolutionScale, ...clock }) }, scene) });
}
function NamedScene({ shader, strength, color, resolutionScale, time, size }) {
    const source = useMemo(() => {
        const effect = Skia.RuntimeEffect.Make(shader);
        if (!effect)
            throw new Error("SceneBackdrop shader did not compile");
        return effect;
    }, [shader]);
    const ink = useMemo(() => [...Skia.Color(color)].slice(0, 3), [color]);
    const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], t: time.value, color: ink, strength }), [ink, size, strength, time]);
    return _jsx(SceneScale, { by: resolutionScale, size: size, children: _jsx(Canvas, { style: StyleSheet.absoluteFill, children: _jsx(Fill, { children: _jsx(Shader, { source: source, uniforms: uniforms, ...(resolutionScale === 1 ? {} : { transform: [{ scale: 1 / resolutionScale }] }) }) }) }) });
}
//# sourceMappingURL=scene-backdrop.js.map