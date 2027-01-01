import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, AppState, BackHandler, Pressable, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { resolveSceneScript, sceneBeatsBetween, scriptedSceneRecipe } from "@hjmds/design-contracts/components/scripted-scene";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";

export { sceneBump, sceneOvershoot, sceneSeg } from "@hjmds/design-contracts/components/scripted-scene";

export type SceneClock = Readonly<{
  /** Milliseconds since the scene began, linear. The scene owns every curve: `sceneSeg(t.value, from, to)`. */
  t: SharedValue<number>;
  /** 0 to 1 while leaving, over `leaveMs`; stays 0 under reduced motion. */
  leave: SharedValue<number>;
  /** The scene shows its settled picture: `t` stands at `durationMs`. Decided once, when the scene mounts. */
  reduced: boolean;
}>;
export type SceneControl = SceneClock & Readonly<{
  /** Leaves now. The beats still ahead are never cued. */
  skip: () => void;
  leaving: boolean;
}>;

/** Read once when the scene mounts, except the callbacks and `active`. Another playing is another `key`. */
export type SceneClockOptions<Beat extends string = string> = Readonly<{
  /** How long the clock runs, the time to read the last picture included. */
  durationMs: number;
  /** Named moments in ms. `onCue` hears each as the clock passes it. */
  beats?: { readonly [Name in Beat]: number };
  /** `false` holds the clock where it is (a screen out of focus). The app in the background always does. */
  active?: boolean;
  /** The scene's own way out (parts moving away) before it is over. Default 0. */
  leaveMs?: number;
  /** How long the settled picture stays under reduced motion. Default 1540. */
  holdMs?: number;
  /** A beat is passed: the product's haptic or sound. At most once each; not for beats that were skipped. */
  onCue?: (beat: Beat) => void;
  /** The one beat still cued under reduced motion, at the start: the haptic that tells the result. */
  reducedCue?: NoInfer<Beat>;
  /** The scene is over, once. Not called when the scene is unmounted first. */
  onDone?: () => void;
}>;

/**
 * The clock of a moment played once (beta). `ScriptedScene` adds the placement, the touch to skip and the announcement;
 * use the hook alone when the scene is part of a screen that owns those.
 */
export function useSceneClock<Beat extends string = string>({
  durationMs, beats, active = true, leaveMs = 0, holdMs = scriptedSceneRecipe.holdMs, onCue, reducedCue, onDone,
}: SceneClockOptions<Beat>): SceneControl {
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
    if (state.current.done) return;
    state.current.done = true;
    latest.current.onDone?.();
  }, []);
  const skip = useCallback(() => {
    if (state.current.left) return;
    state.current.left = true;
    cueing.value = false;
    setLeaving(true);
    if (reduced || leaveMs <= 0) { done(); return; }
    leave.value = withTiming(1, { duration: leaveMs, easing: Easing.in(Easing.quad) }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(done);
    });
  }, [cueing, done, leave, leaveMs, reduced]);
  // A cue already on its way to the JS thread when the scene is skipped is dropped here.
  const cue = useCallback((name: string) => { if (!state.current.left) latest.current.onCue?.(name as Beat); }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => setForeground(next === "active"));
    return () => subscription.remove();
  }, []);
  const running = active && foreground;
  useEffect(() => {
    if (!running) return;
    if (reduced) {
      if (state.current.left) return;
      if (!state.current.cued) {
        state.current.cued = true;
        if (reducedCue !== undefined) cue(reducedCue);
      }
      const timer = setTimeout(skip, holdMs);
      return () => clearTimeout(timer);
    }
    if (!state.current.left) cueing.value = true;
    // A timing counts wall-clock time, so one left running would come back from the background at its end. It is stopped
    // there and a new one carries on from the same place.
    t.value = withTiming(script.durationMs, { duration: Math.max(0, script.durationMs - t.value), easing: Easing.linear });
    return () => cancelAnimation(t);
    // `reducedCue` and `holdMs` are read at the start; a new value must not restart the hold.
  }, [cue, cueing, reduced, running, script, skip, t]);

  useAnimatedReaction(() => t.value, (now) => {
    if (!cueing.value) return;
    for (const name of sceneBeatsBetween(script, passed.value, now)) scheduleOnRN(cue, name);
    passed.value = now;
    // After the cues of the same frame, so a beat at the very end is heard before the scene leaves.
    if (now >= script.durationMs) { cueing.value = false; scheduleOnRN(skip); }
  });

  return useMemo(() => ({ t, leave, reduced, skip, leaving }), [t, leave, reduced, skip, leaving]);
}

export type ScriptedSceneProps<Beat extends string = string> = SceneClockOptions<Beat> & Readonly<{
  /** `overlay` covers the screen it is mounted after; `inline` takes its place in the layout and keeps its last picture. */
  placement?: "overlay" | "inline";
  /** What happens, in one sentence, read once at the start. The picture itself is hidden from screen readers. */
  announcement: string;
  /** Name of the touch that ends the scene early ("Close"). Without it the scene cannot be skipped. */
  skipLabel?: string;
  /** Overlay only: colour behind the scene, a veil or a ground. It fades with the overlay. */
  ground?: string;
  /** Runs once the scene has left, with an overlay still covering the screen below; `resume` uncovers it. Always call it. */
  beforeReveal?: (resume: () => void) => void;
  /** The picture. It takes no touches: the whole scene is the skip target. */
  children: (clock: SceneClock) => ReactNode;
  /** Inline only. Canonical layout-only placement. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * ScriptedScene (beta): a moment of the product played once, such as a pass being printed or a letter opened. HJM keeps the
 * clock, the cues, the touch to skip, the way out, reduced motion and the announcement; the product draws everything.
 * For the app's launch use LaunchScene, which takes over from the system splash and waits for the app.
 */
export function ScriptedScene<Beat extends string = string>({
  placement = "overlay", announcement, skipLabel, ground, beforeReveal, children, layoutStyle, onDone, ...clock
}: ScriptedSceneProps<Beat>) {
  const overlay = placement === "overlay";
  const cover = useSharedValue(overlay ? 0 : 1);
  const [gone, setGone] = useState(false);
  const latest = useRef({ beforeReveal, onDone, announcement });
  latest.current = { beforeReveal, onDone, announcement };
  const coverMs = useRef<number>(scriptedSceneRecipe.coverMs);

  const finish = useCallback(() => { setGone(true); latest.current.onDone?.(); }, []);
  const revealing = useRef(false);
  const reveal = useCallback(() => {
    revealing.current = true;
    if (!overlay) { finish(); return; }
    // Opacity is what reduced motion keeps, so Reanimated must not cut it short.
    cover.value = withTiming(0, { duration: coverMs.current, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(finish);
    });
  }, [cover, finish, overlay]);
  const left = useCallback(() => {
    const wait = latest.current.beforeReveal;
    if (!wait) { reveal(); return; }
    let resumed = false;
    wait(() => { if (!resumed) { resumed = true; reveal(); } });
  }, [reveal]);
  const scene = useSceneClock<Beat>({ ...clock, onDone: left });
  const { skip, t, leave, reduced } = scene;
  coverMs.current = reduced ? scriptedSceneRecipe.reducedCoverMs : scriptedSceneRecipe.coverMs;
  const pictureClock = useMemo<SceneClock>(() => ({ t, leave, reduced }), [t, leave, reduced]);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(latest.current.announcement);
    // A picture that throws in its first render has already sent the scene away; covering now would cancel that.
    if (overlay && !revealing.current) cover.value = withTiming(1, { duration: coverMs.current, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
    // Once: a scene is mounted for one playing.
  }, []);
  const skippable = skipLabel !== undefined;
  useEffect(() => {
    if (!overlay || gone) return;
    // Android's back button must not leave the covered screen while the scene stands over it.
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { if (skippable) skip(); return true; });
    return () => subscription.remove();
  }, [gone, overlay, skip, skippable]);

  const shell = useAnimatedStyle(() => ({ opacity: cover.value }));
  if (overlay && gone) return null;
  return <Animated.View accessibilityViewIsModal={overlay} style={[overlay ? StyleSheet.absoluteFill : layoutStyle, shell]}>
    {overlay && ground !== undefined ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ground }]} /> : null}
    {/* Also without a skip label: it keeps touches from the covered screen and gives a screen reader something to stand on. */}
    <Pressable style={StyleSheet.absoluteFill} {...(skippable ? { onPress: skip } : {})}
      accessibilityRole={skippable ? "button" : "text"} accessibilityLabel={skippable ? `${announcement}. ${skipLabel}` : announcement} />
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={overlay ? styles.stage : undefined}>
      <PictureBoundary onFail={skip}><Picture draw={children} clock={pictureClock} /></PictureBoundary>
    </View>
  </Animated.View>;
}

function Picture({ draw, clock }: Readonly<{ draw: (clock: SceneClock) => ReactNode; clock: SceneClock }>) {
  return <>{draw(clock)}</>;
}

/** A picture that throws costs the moment, not the screen under it: the scene leaves and `onDone` still comes. */
class PictureBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onFail(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

const styles = StyleSheet.create({
  stage: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
});
