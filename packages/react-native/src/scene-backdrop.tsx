import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { resolveSceneBackdrop, sceneBackdropRecipe, type SceneBackdropDescriptor } from "@hjmds/design-contracts/components/scene-backdrop";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from "react-native-reanimated";
import { useHjmNativeTheme } from "./provider.js";

export type { SceneBackdropName, SceneBackdropStrength } from "@hjmds/design-contracts/components/scene-backdrop";
export type SceneBackdropProps = SceneBackdropDescriptor & Readonly<{
  /** Stands in front of the scene in the normal layout, and gives the backdrop its size. */
  children?: ReactNode;
  /** False stops the clock, for a tab or a screen nobody sees. */
  visible?: boolean;
  style?: StyleProp<ViewStyle>;
}>;

/** SceneBackdrop (beta): a slow scene behind content, on the theme's own ground. One a screen; never in list rows. */
export function SceneBackdrop({ scene, strength, color, children, visible = true, style }: SceneBackdropProps) {
  const { palette } = useHjmNativeTheme();
  const resolved = resolveSceneBackdrop({ scene, strength, color });
  return <View style={[{ overflow: "hidden", backgroundColor: palette.theme.bg }, style]}>
    <DecorationBoundary key={scene}><Scene shader={resolved.shader} strength={resolved.strength} color={resolveColorReference(resolved.color, palette)} visible={visible} /></DecorationBoundary>
    {children}
  </View>;
}

// A GPU that refuses the shader costs the picture, not the product's content.
class DecorationBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? null : this.props.children; }
}

function Scene({ shader, strength, color, visible }: Readonly<{ shader: string; strength: number; color: string; visible: boolean }>) {
  const { environment } = useHjmNativeTheme();
  const osReduced = useReducedMotion();
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  const [size, setSize] = useState({ width: 0, height: 0 });
  const source = useMemo(() => {
    const effect = Skia.RuntimeEffect.Make(shader);
    if (!effect) throw new Error("SceneBackdrop shader did not compile");
    return effect;
  }, [shader]);
  const time = useSharedValue<number>(sceneBackdropRecipe.stillTime);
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
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}
    onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}>
    <Canvas style={StyleSheet.absoluteFill}><Fill><Shader source={source} uniforms={uniforms} /></Fill></Canvas>
  </View>;
}
