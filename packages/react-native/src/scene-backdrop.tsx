import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { resolveSceneBackdrop, type SceneBackdropDescriptor } from "@hjmds/design-contracts/components/scene-backdrop";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useDerivedValue } from "react-native-reanimated";
import { SceneBoundary, SceneHost, SceneScale, type SceneClock, type SceneHostProps } from "./internal/scene-host.js";
import { useHjmNativeTheme } from "./provider.js";
import { SceneBackdropCore, type SceneBackdropCoreProps } from "./scene-backdrop-core.js";

export type { SceneBackdropName, SceneBackdropStrength } from "@hjmds/design-contracts/components/scene-backdrop";
export type { SceneClock };
export type SceneBackdropProps =
  | (SceneHostProps & SceneBackdropDescriptor & Readonly<{ renderScene?: never; sceneKey?: never }>)
  | (SceneBackdropCoreProps & Readonly<{ scene?: never; strength?: never; color?: never }>);

/**
 * SceneBackdrop (beta): a slow scene behind content, on the theme's own ground. One a screen; never in list rows. Chosen by
 * name with `scene`, or drawn by the product with `renderScene`, which ./scene-backdrop-core offers without Skia.
 */
export function SceneBackdrop(props: SceneBackdropProps) {
  return props.renderScene === undefined ? <NamedSceneBackdrop {...props} /> : <SceneBackdropCore {...props} />;
}

function NamedSceneBackdrop({ scene, strength, color, resolutionScale = 1, ...host }: SceneHostProps & SceneBackdropDescriptor) {
  const { palette } = useHjmNativeTheme();
  const resolved = resolveSceneBackdrop({ scene, strength, color });
  return <SceneHost {...host} draw={(clock) => <SceneBoundary key={scene}>
    <NamedScene shader={resolved.shader} strength={resolved.strength} color={resolveColorReference(resolved.color, palette)} resolutionScale={resolutionScale} {...clock} />
  </SceneBoundary>} />;
}

function NamedScene({ shader, strength, color, resolutionScale, time, size }: SceneClock & Readonly<{ shader: string; strength: number; color: string; resolutionScale: 1 | 2 }>) {
  const source = useMemo(() => {
    const effect = Skia.RuntimeEffect.Make(shader);
    if (!effect) throw new Error("SceneBackdrop shader did not compile");
    return effect;
  }, [shader]);
  const ink = useMemo(() => [...Skia.Color(color)].slice(0, 3), [color]);
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], t: time.value, color: ink, strength }), [ink, size, strength, time]);
  return <SceneScale by={resolutionScale} size={size}>
    {/* The shader keeps counting in full-size points on a smaller canvas, so its drops and stars stay as large. */}
    <Canvas style={StyleSheet.absoluteFill}><Fill><Shader source={source} uniforms={uniforms} {...(resolutionScale === 1 ? {} : { transform: [{ scale: 1 / resolutionScale }] })} /></Fill></Canvas>
  </SceneScale>;
}
