import { advanceSceneTime, sceneBackdropRecipe, sceneFrameDue } from "@hjmds/design-contracts/components/scene-backdrop";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useHjmNativeTheme } from "../provider.js";

export type SceneClock = Readonly<{
  /** Seconds. It starts at `stillTime` and stands still while nothing should move. */
  time: SharedValue<number>;
  /** False while the clock stands, so the scene can rest whatever else it moves. */
  moving: boolean;
  /** What to draw on, in points: the backdrop's own size, or half of it with `resolutionScale={2}`. Never zero. */
  size: Readonly<{ width: number; height: number }>;
}>;
export type SceneHostProps = Readonly<{
  /** Stands in front of the scene in the normal layout, and gives the backdrop its size. */
  children?: ReactNode;
  /** False stops the clock, for a tab or a screen nobody sees. */
  visible?: boolean;
  /** True stops the clock because the person asked for it. */
  paused?: boolean;
  /** True keeps a still picture. The product reads the phone's low power mode; HJM brings no battery module. */
  lowPower?: boolean;
  /** Seconds the clock starts from: the one picture shown where nothing may move. Default 4. */
  stillTime?: number;
  /** Least milliseconds between two drawings. Default 0, every frame; 50 is enough for clouds. */
  frameIntervalMs?: number;
  /** 2 draws at half size and enlarges: a quarter of the pixels, for scenes with no fine line. */
  resolutionScale?: 1 | 2;
  /** Names the scene as a picture. Without it the scene is decoration and is not read. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}>;
type Draw = (clock: SceneClock, reduced: boolean) => ReactNode;

/** Ground, clock and stopping rules shared by the named scenes and a product's own. No Skia here. */
export function SceneHost({ children, style, ...layer }: SceneHostProps & Readonly<{ draw: Draw }>) {
  const { palette } = useHjmNativeTheme();
  return <View style={[{ overflow: "hidden", backgroundColor: palette.theme.bg }, style]}>
    <SceneLayer {...layer} />
    {children}
  </View>;
}

function SceneLayer({ draw, visible = true, paused = false, lowPower = false, stillTime = sceneBackdropRecipe.stillTime, frameIntervalMs = 0,
  accessibilityLabel }: Omit<SceneHostProps, "children" | "style"> & Readonly<{ draw: Draw }>) {
  const { environment } = useHjmNativeTheme();
  const osReduced = useReducedMotion();
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  const [size, setSize] = useState({ width: 0, height: 0 });
  const time = useSharedValue<number>(stillTime);
  const last = useSharedValue(0);
  const clock = useFrameCallback(({ timestamp }) => {
    "worklet";
    const passed = timestamp - last.value;
    if (!sceneFrameDue(passed, frameIntervalMs)) return;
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
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}
    {...(named ? { accessible: true, accessibilityRole: "image" as const, accessibilityLabel }
      : { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const })}
    onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}>
    {draw({ time, moving, size }, reduced)}
  </View>;
}

/** A scene that cannot be drawn costs the picture, not the product's content. */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? null : this.props.children; }
}

/** Lays its children out at `1 / by` of `size` and enlarges them back over it. */
export function SceneScale({ by, size, children }: Readonly<{ by: 1 | 2; size: SceneClock["size"]; children: ReactNode }>) {
  if (by === 1) return <>{children}</>;
  return <View style={{ position: "absolute", left: 0, top: 0, width: size.width / by, height: size.height / by, transformOrigin: "top left", transform: [{ scale: by }] }}>{children}</View>;
}

type RenderScene = (clock: SceneClock) => ReactNode;

/** The product's scene. A new `sceneKey` fades the next one in over the last, which stays solid beneath it: fading both would show the ground. */
export function ProductScene({ render, sceneKey, resolutionScale, reduced, clock }: Readonly<{
  render: RenderScene; sceneKey: string | number | undefined; resolutionScale: 1 | 2; reduced: boolean; clock: SceneClock;
}>) {
  const last = useRef(render);
  const [shown, setShown] = useState<Readonly<{ key: string | number | undefined; serial: number; fades: boolean; leaving: Readonly<{ serial: number; fades: boolean; render: RenderScene }> | null }>>(
    { key: sceneKey, serial: 0, fades: false, leaving: null });
  if (shown.key !== sceneKey) setShown({ key: sceneKey, serial: shown.serial + 1, fades: !reduced,
    leaving: reduced ? null : { serial: shown.serial, fades: shown.fades, render: last.current } });
  useEffect(() => { last.current = render; });
  const settle = useCallback((serial: number) => setShown((now) => now.serial === serial ? { ...now, leaving: null } : now), []);
  const size = resolutionScale === 1 ? clock.size : { width: clock.size.width / resolutionScale, height: clock.size.height / resolutionScale };
  const layers = [...(shown.leaving ? [shown.leaving] : []), { serial: shown.serial, fades: shown.fades, render }];
  return <>{layers.map((layer) => <SceneFade key={layer.serial} serial={layer.serial} fades={layer.fades} onShown={settle}>
    <SceneBoundary><SceneScale by={resolutionScale} size={clock.size}><Drawing render={layer.render} clock={{ ...clock, size }} /></SceneScale></SceneBoundary>
  </SceneFade>)}</>;
}

// Called from a component of its own, so that the boundary above catches what the product throws.
function Drawing({ render, clock }: Readonly<{ render: RenderScene; clock: SceneClock }>) { return <>{render(clock)}</>; }

function SceneFade({ serial, fades, onShown, children }: Readonly<{ serial: number; fades: boolean; onShown: (serial: number) => void; children: ReactNode }>) {
  const opacity = useSharedValue(fades ? 0 : 1);
  useEffect(() => {
    if (!fades) return;
    opacity.value = withTiming(1, { duration: sceneBackdropRecipe.crossfade }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(onShown, serial);
    });
  }, [fades, onShown, opacity, serial]);
  const fading = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[StyleSheet.absoluteFill, fading]}>{children}</Animated.View>;
}
