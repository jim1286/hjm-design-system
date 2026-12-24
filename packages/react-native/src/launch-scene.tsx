import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { StatusBar, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/**
 * The launch animation's shell. The system splash can only be a still picture, so an app keeps it up, draws the same
 * picture here, and this takes over: one clock, a touch to skip, a way out once the app is ready, reduced motion.
 * What moves is the app's own (its icon character); HJM stays free of expo-splash-screen, so the app hides the system
 * splash in `onStart`. The numbers come from Utilverse's launch (2026-12-22), which the user chose as the model.
 */
export const launchTiming = {
  /** The scene has been told by here: it leaves as soon as the app is ready. */
  hold: 1350,
  /** How long leaving takes. */
  leave: 360,
  /** It leaves by here even if the app never reports ready. */
  cap: 4000,
  /** If the first picture never reports back, the system splash still goes away after this long. */
  pictureLimit: 1000,
} as const;

/** How far `t` is through `from`..`to`, held to 0..1. */
export function launchPart(t: number, from: number, to: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}
/** Up and back down once over `from`..`to`: 0 at both ends, 1 in the middle. */
export function launchBump(t: number, from: number, to: number): number {
  "worklet";
  return Math.sin(Math.PI * launchPart(t, from, to));
}
/** Ease-out that runs a little past 1 and settles back on it. */
export function launchOvershoot(p: number): number {
  "worklet";
  return 1 + 2.5 * (p - 1) ** 3 + 1.5 * (p - 1) ** 2;
}
/** Whether to leave now: the scene is told (or was touched away) and the app is ready, or time is up. */
export function launchShouldLeave(t: number, ready: boolean, skipped: boolean): boolean {
  "worklet";
  return t >= launchTiming.cap || (ready && (skipped || t >= launchTiming.hold));
}
/** How solid the ground still is while leaving. */
function groundOpacity(leave: number): number {
  "worklet";
  return 1 - launchPart(leave, 0.15, 1);
}

export type LaunchClock = Readonly<{
  /** Milliseconds since the system splash was hidden. 0 must draw exactly the system splash's picture. */
  t: SharedValue<number>;
  /** 0 to 1 while leaving. The scene fades or moves its own parts away; the ground clears by itself. */
  leave: SharedValue<number>;
  /** Call once every picture of the first frame is decoded (`Image.onLoadEnd`). Until then the system splash stays. */
  pictureReady: () => void;
}>;
export type LaunchSceneProps = Readonly<{
  /** The app underneath can be seen. Never wait for the network here. */
  ready: boolean;
  /** The system splash's background colour. It is the splash's, not the theme's: both must be the same picture. */
  ground: string;
  /** Status bar text over `ground` while the scene plays; the app's own style returns once the ground is half gone. */
  statusBar?: "dark-content" | "light-content";
  /** The first frame is on screen: hide the system splash now, without a fade. */
  onStart: () => void;
  /** Nothing covers the app any more. Open launch-time sheets and permission prompts from here: a native modal draws
   * over the scene. Also called when the scene does not play again, so an app can wait for it safely. */
  onDone?: () => void;
  children: (clock: LaunchClock) => ReactNode;
}>;

// Once per process: Android can rebuild the activity, and with it this tree, while the app keeps running.
let played = false;

/** Mount beside the app, after it; the app mounts and loads underneath. */
export function LaunchScene(props: LaunchSceneProps) {
  const [shown, setShown] = useState(!played);
  const { onStart, onDone } = props;
  const latest = useRef({ onStart, onDone });
  latest.current = { onStart, onDone };
  const start = useCallback(() => latest.current.onStart(), []);
  const done = useCallback(() => { played = true; setShown(false); latest.current.onDone?.(); }, []);
  // A rebuilt tree has nothing to play, but its new system splash still has to go and the app must not wait for a scene.
  useEffect(() => { if (played) { start(); latest.current.onDone?.(); } }, [start]);
  return shown ? <Stage {...props} onStart={start} onDone={done} /> : null;
}

function Stage({ ready, ground, statusBar = "dark-content", onStart, onDone, children }: LaunchSceneProps & { onDone: () => void }) {
  // Not the provider's value: that one is `true` until the OS answers a promise, and an app that is ready sooner would
  // lose its scene. Reanimated holds the OS setting from its own start, so it is right on the first frame.
  const reduced = useReducedMotion();
  const [started, setStarted] = useState(false);
  const begun = useRef(false);
  const t = useSharedValue(0);
  const leave = useSharedValue(0);
  const appReady = useSharedValue(false);
  const skipped = useSharedValue(false);
  const pictureReady = useCallback(() => {
    if (begun.current) return;
    begun.current = true;
    onStart();
    setStarted(true);
  }, [onStart]);

  useEffect(() => {
    const limit = setTimeout(pictureReady, launchTiming.pictureLimit);
    return () => clearTimeout(limit);
  }, [pictureReady]);
  useEffect(() => { appReady.value = ready; }, [appReady, ready]);
  useEffect(() => {
    if (!started) return;
    // One linear clock in milliseconds; the app's scene owns every curve.
    if (!reduced) { t.value = withTiming(launchTiming.cap, { duration: launchTiming.cap, easing: Easing.linear }); return; }
    // Reduced motion: the still picture until the app is ready, then a cut.
    if (ready) { onDone(); return; }
    const limit = setTimeout(onDone, launchTiming.cap);
    return () => clearTimeout(limit);
  }, [onDone, ready, reduced, started, t]);

  useAnimatedReaction(() => launchShouldLeave(t.value, appReady.value, skipped.value), (go, was) => {
    if (!go || was) return;
    leave.value = withTiming(1, { duration: launchTiming.leave, easing: Easing.in(Easing.quad) }, () => { scheduleOnRN(onDone); });
  });

  const clock = useMemo(() => ({ t, leave, pictureReady }), [t, leave, pictureReady]);
  const clearing = useAnimatedStyle(() => ({ opacity: groundOpacity(leave.value) }));
  // Decoration: hidden from screen readers, which read the app at once. Any touch, from the moment it lands, must not
  // reach the app hidden underneath, and cuts the scene short.
  return <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    onStartShouldSetResponder={() => true} onResponderGrant={() => { skipped.value = true; }}>
    <GroundStatusBar barStyle={statusBar} leave={leave} />
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ground }, clearing]} />
    <View style={styles.stage} pointerEvents="none">{children(clock)}</View>
  </View>;
}

/**
 * A dark theme's white status bar text would vanish on the splash's white ground, and the ground's dark text on the dark
 * app once that shows through, so it lets go halfway instead of with the scene (2026-12-25 Diairy, Unairplane).
 * Its own component: letting go must not render the app's scene again in the middle of its way out.
 */
function GroundStatusBar({ barStyle, leave }: Readonly<{ barStyle: "dark-content" | "light-content"; leave: SharedValue<number> }>) {
  const [held, setHeld] = useState(true);
  useAnimatedReaction(() => groundOpacity(leave.value) <= 0.5, (gone, was) => {
    if (gone && !was) scheduleOnRN(setHeld, false);
  });
  return held ? <StatusBar barStyle={barStyle} /> : null;
}

const styles = StyleSheet.create({
  stage: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
});
