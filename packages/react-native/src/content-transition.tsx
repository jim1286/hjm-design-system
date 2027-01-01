import { contentTransitionMotion, resolveContentTransition, resolveRevealFrames, resolveRevealIntervals, resolveStampTransition, revealTextMotion, stampTransition, type ContentTransitionPreset, type StampTransitionOptions } from "@hjmds/design-contracts/content-transition";
import type { TextVariant } from "@hjmds/design-contracts/foundations";
import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Animated, AppState, Easing, View, type LayoutChangeEvent } from "react-native";
import { easing, motion as timing, spacing, stagger } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";
import { Text } from "./primitives.js";
import { settleValue } from "./internal/settle-value.js";

export type ContentTransitionProps = {
  /** `stamp` comes down on its place and stops dead; only for a moment the product confirms, never a profile's default. */
  preset?: ContentTransitionPreset | "stamp"; travelDirection?: "forward" | "backward"; stateKey: string; children: ReactNode; motion?: "system" | "none"; animateHeight?: boolean; enterOnMount?: boolean;
  /** `preset="stamp"` only. */
  stamp?: StampTransitionOptions;
  /** `preset="stamp"` only: it touches the page, once a stamp — the product's haptic. At once when it does not animate. */
  onLand?: () => void;
};
export function ContentTransition({ stateKey, children, motion: preference = "system", preset: suppliedPreset, travelDirection = "forward", animateHeight = false, enterOnMount = false, stamp, onLand }: ContentTransitionProps) {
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
  const targetHeight = useRef<number | null>(null);
  const [measured, setMeasured] = useState(false);
  const heightEnabled = animateHeight && !environment.reducedMotion && preference !== "none";
  useEffect(() => {
    const settle = () => { height.stopAnimation(); if (targetHeight.current !== null) settleValue(height, targetHeight.current); };
    if (!heightEnabled) { settle(); return; }
    const sub = AppState.addEventListener("change", state => { if (state !== "active") settle(); });
    return () => { sub.remove(); settle(); };
  }, [height, heightEnabled]);
  const measureHeight = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    if (next === targetHeight.current) return;
    const firstMeasurement = targetHeight.current === null;
    targetHeight.current = next;
    setMeasured(true);
    height.stopAnimation();
    if (firstMeasurement || !heightEnabled || AppState.currentState !== "active") { height.setValue(next); return; }
    // Height is a layout property, so this opt-in uses the JS driver. The
    // opacity/transform path stays on the native driver and inputs stay unique.
    Animated.timing(height, { toValue: next, duration: timing.normal, easing: Easing.bezier(...easing.enter), useNativeDriver: false }).start();
  };
  const previous = useRef<string | null>(null);
  useEffect(() => {
    opacity.stopAnimation();
    const land = () => { if (landing.current.due) { landing.current.due = false; landing.current.onLand?.(); } };
    // A new data row can opt in without using a timer or changing an existing row's key.
    const changed = previous.current === null ? enterOnMount : previous.current !== stateKey; previous.current = stateKey;
    const down = landing.current.falling;
    if (changed) landing.current.due = down !== null;
    if (!changed || environment.reducedMotion || preference === "none" || AppState.currentState !== "active") { settleValue(opacity, 1); land(); return; }
    settleValue(opacity, 0);
    // RN's implicit easing differs from Web. Translate the shared curve instead
    // of introducing another engine for a single opacity/transform transition.
    const animation = Animated.timing(opacity, down
      ? { toValue: 1, duration: stampTransition.duration, delay: down.delayMs, easing: Easing.bezier(...easing[stampTransition.easing]), useNativeDriver: true }
      : { toValue: 1, duration: timing.normal, easing: Easing.bezier(...easing.enter), useNativeDriver: true });
    if (down) animation.start(({ finished }) => { if (finished) land(); });
    else animation.start();
    const sub = AppState.addEventListener("change", state => { if (state !== "active") { animation.stop(); opacity.setValue(1); land(); } });
    return () => { animation.stop(); sub.remove(); };
    // A new preset/direction mid-flight must settle the current content rather
    // than bend an already running transform onto a different path.
  }, [stateKey, opacity, environment.reducedMotion, environment.direction, preference, preset, stamping, enterOnMount, travelDirection]);
  // A stamp hugs its content to turn about its own middle: in a full-width box a short mark swung in from outside the screen.
  // Keep only the current subtree; exit copies could remain touchable or spoken.
  return <Animated.View style={heightEnabled && measured ? { height, overflow: "hidden" } : undefined}><View onLayout={animateHeight ? measureHeight : undefined}><Animated.View style={falling
    ? { alignSelf: "flex-start", opacity: opacity.interpolate({ inputRange: [0, stampTransition.solidAt, 1], outputRange: [0, 1, 1] }), transform: [{ scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [falling.fromScale, 1] }) }, { rotate: opacity.interpolate({ inputRange: [0, 1], outputRange: [`${falling.tiltDeg}deg`, "0deg"] }) }] }
    : { opacity, transform: [{ translateX: opacity.interpolate({ inputRange: [0, 1], outputRange: [from.translateX, 0] }) }, { translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [from.translateY, 0] }) }, { scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [from.scale, 1] }) }] }}>{children}</Animated.View></View></Animated.View>;
}
export function TextTransition({ text, motion: preference, preset }: { preset?: ContentTransitionPreset; text: string; motion?: "system" | "none" }) {
  return <ContentTransition stateKey={text} {...(preset ? { preset } : {})} {...(preference ? { motion: preference } : {})}><Text>{text}</Text></ContentTransition>;
}

export type EnterStaggerProps = Readonly<{
  children: ReactNode;
  /** `none` shows the children at once. */
  motion?: "system" | "none";
  /**
   * Space between the sections (a spacing token). The group wraps each child in its own box, so the product cannot
   * space them itself, and `layoutStyle` carries no gap (the recipe owns rhythm).
   */
  gap?: keyof typeof spacing;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Screen sections entering in order, once, when the group mounts: each direct child fades in and rises
 * `stagger.distance` over `motion.normal` with the enter curve, `stagger.step` ms after the previous, the delay capped at
 * the `stagger.maxSteps`-th child. Children added or re-rendered later appear without motion: a list row, content that
 * scrolls in or a tab revisited must not replay it (motion.md frequency rule). Reduced motion fades all children
 * together without travel; an inactive app shows the end state. No blur on Native: RN's `filter` blur is Android-only.
 */
export function EnterStagger({ children, motion: preference = "system", gap, layoutStyle }: EnterStaggerProps) {
  const { environment } = useHjmNativeTheme();
  const items = Children.toArray(children);
  // The children present at mount, each with its own progress; decided once so later renders never replay.
  const [{ play, entering }] = useState(() => {
    const play = preference !== "none" && AppState.currentState === "active";
    return { play, entering: new Map(items.map((child) => [isValidElement(child) ? child.key : null, new Animated.Value(play ? 0 : 1)] as const)) };
  });
  const reduced = useRef(environment.reducedMotion);
  useEffect(() => {
    if (!play) return;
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
    const settle = () => { group.stop(); for (const value of values) value.setValue(1); };
    const subscription = AppState.addEventListener("change", (state) => { if (state !== "active") settle(); });
    return () => { subscription.remove(); settle(); };
    // Mount only: the entrance is never replayed.
  }, []);
  return (
    <View style={[gap === undefined ? null : { gap: spacing[gap] }, layoutStyle]}>
      {items.map((child, index) => {
        const key = isValidElement(child) ? child.key : index;
        const progress = isValidElement(child) ? entering.get(child.key) : undefined;
        if (!progress) return <View key={key}>{child}</View>;
        const rise = reduced.current ? 0 : stagger.distance;
        return (
          <Animated.View key={key} style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] }}>
            {child}
          </Animated.View>
        );
      })}
    </View>
  );
}

export type IconTransitionProps = Readonly<{
  /** The state the glyph shows ("copy" → "copied"); a new key swaps the glyph. */
  stateKey: string;
  children: ReactNode;
  motion?: "system" | "none";
}>;

/**
 * A glyph swapped when its state changes (copy → check, play ↔ pause): inside a box the size of the current glyph, the
 * old one fades and shrinks to `contentTransitionMotion.icon` while the new one fades and grows from it, both over
 * `motion.fast`. Unlike ContentTransition the old glyph stays for those 120ms: a glyph is not a press target and is
 * hidden from assistive tech (the button's label names it), so the reasons ContentTransition keeps no exit copy do not
 * apply. Reduced motion swaps at once. The product decides when to swap back through `stateKey`.
 */
export function IconTransition({ stateKey, children, motion: preference = "system" }: IconTransitionProps) {
  const { environment } = useHjmNativeTheme();
  const enter = useRef(new Animated.Value(1)).current;
  const exit = useRef(new Animated.Value(0)).current;
  const [previous, setPrevious] = useState<Readonly<{ key: string; node: ReactNode }> | null>(null);
  const shown = useRef<Readonly<{ key: string; node: ReactNode }>>({ key: stateKey, node: children });
  const running = useRef<Animated.CompositeAnimation | null>(null);
  // Before paint, so the new glyph never shows a frame at full size without the old one fading out.
  useLayoutEffect(() => {
    const old = shown.current;
    if (old.key === stateKey) return;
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
    animation.start(({ finished }) => { if (finished) setPrevious((current) => (current?.key === old.key ? null : current)); });
  }, [stateKey]);
  // Track what is on screen after the swap check above has read the previous glyph.
  useLayoutEffect(() => { shown.current = { key: stateKey, node: children }; });
  useEffect(() => () => running.current?.stop(), []);
  const scale = (value: Animated.Value) => value.interpolate({ inputRange: [0, 1], outputRange: [contentTransitionMotion.icon, 1] });
  return (
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ opacity: enter, transform: [{ scale: scale(enter) }] }}>{children}</Animated.View>
      {previous ? (
        <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", opacity: exit, transform: [{ scale: scale(exit) }] }}>
          {previous.node}
        </Animated.View>
      ) : null}
    </View>
  );
}

export type RevealTextProps = Readonly<{
  /** The result. It is the accessible text from the start: the flicker is hidden from assistive tech. */
  value: string;
  /** Texts flickered through before `value` lands (shuffle them for a varying order). `value` among them is skipped. */
  candidates: readonly string[];
  /** A new key replays the reveal (each draw). The first key shows `value` at once unless `revealOnMount`. */
  revealKey: string;
  revealOnMount?: boolean;
  /** `none` shows `value` at once. */
  motion?: "system" | "none";
  /** HJM Text variant of the flicker and the result; the box is as wide as the widest of them, so nothing reflows. */
  variant?: TextVariant;
  /** `center` for a result centred in its slot; default follows the reading direction. */
  align?: "start" | "center";
  /** Once each reveal lands (at once when it does not animate): the product's haptic or next step. */
  onSettle?: () => void;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * A drawn result revealed in place (2026-12-13 Utilverse round 17): candidate texts flicker, slowing from 40 to 120ms a
 * frame (`revealTextMotion`, `resolveRevealIntervals`), then `value` lands and settles from
 * `contentTransitionMotion.scale` over `motion.fast` with the enter curve. Hidden copies of every text reserve the widest
 * width so the slot never reflows. Assistive tech reads `value` only; announcing it is the product's (as with
 * TextTransition). Reduced motion, `motion="none"` and an inactive app land at once.
 */
export function RevealText({ value, candidates, revealKey, revealOnMount = false, motion: preference = "system", variant, align = "start", onSettle, layoutStyle }: RevealTextProps) {
  const { environment } = useHjmNativeTheme();
  const frames = resolveRevealFrames(candidates, value);
  const [frame, setFrame] = useState<string | null>(null);
  const settle = useRef(new Animated.Value(1)).current;
  const played = useRef<string | null>(revealOnMount ? null : revealKey);
  const latest = useRef({ frames, onSettle });
  latest.current = { frames, onSettle };
  useLayoutEffect(() => {
    if (played.current === revealKey) return;
    played.current = revealKey;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let landing: Animated.CompositeAnimation | null = null;
    const land = (animate: boolean) => {
      for (const timer of timers.splice(0)) clearTimeout(timer);
      setFrame(null);
      if (animate) {
        settle.setValue(0);
        landing = Animated.timing(settle, { toValue: 1, duration: revealTextMotion.settleMs, easing: Easing.bezier(...easing.enter), useNativeDriver: true });
        landing.start();
      } else {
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
    setFrame(sequence[0]!);
    let at = 0;
    sequence.forEach((_, index) => {
      at += intervals[index]!;
      timers.push(setTimeout(() => (index + 1 < sequence.length ? setFrame(sequence[index + 1]!) : land(true)), at));
    });
    // Leaving the app lands the result: timers do not run in the background and the flicker has no end state there.
    const subscription = AppState.addEventListener("change", (state) => { if (state !== "active" && timers.length > 0) land(false); });
    return () => {
      subscription.remove();
      for (const timer of timers.splice(0)) clearTimeout(timer);
      landing?.stop();
      settle.setValue(1);
    };
  }, [revealKey]);
  const textAlign = align === "center" ? "center" : undefined;
  const scale = settle.interpolate({ inputRange: [0, 1], outputRange: [contentTransitionMotion.scale, 1] });
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={value} style={layoutStyle}>
      <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ transform: [{ scale }] }}>
        <Text {...(variant ? { variant } : {})} align={textAlign}>{frame ?? value}</Text>
      </Animated.View>
      {/* Width reservation: every text at zero height, so the widest decides the box and the flicker never reflows. */}
      {[...new Set([value, ...candidates])].map((text) => (
        <Text key={text} {...(variant ? { variant } : {})} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ height: 0, opacity: 0 }}>{text}</Text>
      ))}
    </View>
  );
}
