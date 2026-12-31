import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, View, type LayoutChangeEvent } from "react-native";
import { resolveCellGridCategoryColors } from "@hjmds/design-contracts/components/cell-grid";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  nextTouchPickerNumber, pickTouchPickerResult, resolveTouchPickerRing, touchPickerMinimum, touchPickerRecipe, validateTouchPicker,
  type TouchPickerMode, type TouchPickerResult,
} from "@hjmds/design-contracts/components/touch-picker";
import { easing, fontWeight, spacing, spring } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { OwnedTouches } from "./internal/owned-touches.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { TouchPickerMode, TouchPickerResult };

export type TouchPickerProps = Readonly<{
  /** Accessible name of the pad. */
  label: string;
  /** `"one"` picks a finger, `"teams"` splits all of them. Default `"one"`. */
  mode?: TouchPickerMode;
  /** Teams of `mode="teams"`, 2 to 5. It waits for at least one finger a team. Default 2. */
  teams?: number;
  /** How long the fingers have to stay the same before a pick, in ms. Default 1,500. */
  settleMs?: number;
  /** 0 up to 1. Default Math.random; a test gives its own. */
  random?: () => number;
  /** Once a round. The rings stay until every finger of the round is up; then the pad starts over. */
  onPick: (result: TouchPickerResult) => void;
  /** The numbers on the pad whenever a finger joins or leaves before a pick, and when the pad starts over. */
  onFingersChange?: (numbers: readonly number[]) => void;
  /** Shown while no finger is down: what to do. */
  children?: ReactNode;
  /** Default `false`. Turning it on lets go of every finger. */
  disabled?: boolean;
  /** Canonical layout-only placement. `flex: 1` fills the screen. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

type Finger = { number: number | null; readonly x: Animated.Value; readonly y: Animated.Value };
type Seated = Finger & { number: number };
type Round = Readonly<{ seated: readonly Seated[]; result: TouchPickerResult | null }>;
const emptyRound: Round = { seated: [], result: null };
const numbersOf = (seated: readonly Seated[]) => seated.map(({ number }) => number).sort((a, b) => a - b);

/**
 * TouchPicker (beta): people each put a finger on the pad, a numbered ring follows every finger, and when nobody joins or
 * leaves for a moment one is picked or all are split into teams. It needs fingers on the glass: the product offers another
 * way to pick. It does not vibrate; the callbacks say when a product may.
 */
export function TouchPicker({
  label, mode = "one", teams = touchPickerRecipe.teams.default, settleMs = touchPickerRecipe.settleMs, random = Math.random, onPick, onFingersChange, children, disabled = false, layoutStyle,
}: TouchPickerProps) {
  validateTouchPicker({ label, teams, settleMs });
  const { environment, palette, tokens } = useHjmNativeTheme();
  const reducedMotion = environment.reducedMotion;
  const [round, setRound] = useState(emptyRound);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Two fingers can move and lift between renders, so what is on the pad is kept here and `round` only draws it.
  const pad = useRef({ down: new Map<number, Finger>(), round: emptyRound }).current;
  const swell = useRef(new Animated.Value(0)).current;
  const latest = useRef({ random, onPick, onFingersChange });
  latest.current = { random, onPick, onFingersChange };

  const show = useCallback((next: Round) => { pad.round = next; setRound(next); }, [pad]);
  /** A finger without a number came after the pick, or on a full pad. */
  const seat = (kept: readonly Seated[]) => {
    const seated = [...kept];
    for (const finger of pad.down.values()) {
      if (finger.number !== null) continue;
      finger.number = nextTouchPickerNumber(seated.map(({ number }) => number));
      if (finger.number !== null) seated.push(finger as Seated);
    }
    show({ seated, result: null });
    latest.current.onFingersChange?.(numbersOf(seated));
  };
  const down = (id: number, at: Readonly<{ x: number; y: number }>) => {
    // Android also gives this gesture the fingers that land beside the pad while one is on it.
    if (at.x < 0 || at.y < 0 || at.x > size.width || at.y > size.height) return;
    pad.down.set(id, { number: null, x: new Animated.Value(at.x), y: new Animated.Value(at.y) });
    if (pad.round.result === null && pad.round.seated.length < touchPickerRecipe.maxFingers) seat(pad.round.seated);
  };
  const move = (id: number, at: Readonly<{ x: number; y: number }>) => {
    const finger = pad.down.get(id);
    finger?.x.setValue(at.x);
    finger?.y.setValue(at.y);
  };
  const up = (id: number) => {
    const finger = pad.down.get(id);
    if (!finger || !pad.down.delete(id)) return;
    const { seated, result } = pad.round;
    if (result === null) {
      if (finger.number !== null) seat(seated.filter((other) => other !== finger));
      return;
    }
    const held = [...pad.down.values()];
    if (!seated.some((other) => held.includes(other))) seat([]);
  };

  const { seated, result } = round;
  const settling = !disabled && result === null && seated.length >= touchPickerMinimum(mode, teams);
  // `seated` is a new array whenever someone joins or leaves, which starts the wait again; a moving finger does not.
  useEffect(() => {
    if (!settling) return;
    const growth = reducedMotion ? null : Animated.timing(swell, { toValue: 1, duration: settleMs, easing: Easing.bezier(...easing.standard), useNativeDriver: true });
    growth?.start();
    const timer = setTimeout(() => {
      // A finger that left a moment ago may not be rendered yet; its own wait follows.
      if (pad.round.seated !== seated) return;
      const next = pickTouchPickerResult(numbersOf(seated), mode, teams, latest.current.random);
      show({ seated, result: next });
      latest.current.onPick(next);
    }, settleMs);
    return () => { clearTimeout(timer); growth?.stop(); swell.setValue(0); };
  }, [mode, pad, reducedMotion, seated, settleMs, settling, show, swell, teams]);

  const measure = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) =>
    setSize((now) => (now.width === width && now.height === height ? now : { width, height }));
  const { pad: frame } = touchPickerRecipe;
  return (
    <View style={[{ width: "100%" }, layoutStyle]}>
      <OwnedTouches disabled={disabled} onDown={down} onMove={move} onUp={up}>
        {/* Where a finger is does not mirror with the reading direction. */}
        <View collapsable={false} accessible accessibilityLabel={label} accessibilityState={{ disabled }} onLayout={measure}
          style={{ direction: "ltr", flexGrow: 1, minHeight: frame.minHeight, overflow: "hidden", alignItems: "center", justifyContent: "center", padding: spacing.lg, borderRadius: tokens.radius[frame.radius],
            borderWidth: frame.borderWidth, borderColor: resolveColorReference(frame.border, palette), backgroundColor: resolveColorReference(frame.background, palette) }}>
          {seated.length === 0 && children !== undefined ? <View pointerEvents="none" style={{ direction: environment.direction }}>{children}</View> : null}
          {seated.map((finger) => <Ring key={finger.number} finger={finger} result={result} swell={swell} width={size.width} reducedMotion={reducedMotion} />)}
        </View>
      </OwnedTouches>
    </View>
  );
}

function Ring({ finger, result, swell, width, reducedMotion }: Readonly<{ finger: Seated; result: TouchPickerResult | null; swell: Animated.Value; width: number; reducedMotion: boolean }>) {
  const { environment, palette, tokens } = useHjmNativeTheme();
  const { ring, tone, text } = resolveTouchPickerRing(finger.number, result);
  const { background, content } = resolveCellGridCategoryColors(tone, environment.theme, palette.theme);
  const { size, width: line, opacity } = touchPickerRecipe.rings[ring];
  const { badge } = touchPickerRecipe;
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (ring !== "chosen" || reducedMotion) return;
    pop.setValue(0.8);
    const animation = Animated.spring(pop, { toValue: 1, ...spring.expressive, useNativeDriver: true });
    animation.start();
    return () => { animation.stop(); pop.setValue(1); };
  }, [pop, reducedMotion, ring]);
  const grown = swell.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + touchPickerRecipe.swell] });
  // Room for the ring at its largest, so the number does not touch it.
  const away = (ring === "waiting" ? size * (1 + touchPickerRecipe.swell) : size) / 2 + badge.gap;
  const half = badge.size / 2;
  // The number stays on the pad: under the ring near the top edge, and inside the left and right edges.
  const top = finger.y.interpolate({ inputRange: [away + badge.size, away + badge.size + 1], outputRange: [away, -away - badge.size], extrapolate: "clamp" });
  const across = width > size ? finger.x.interpolate({ inputRange: [half, width - half], outputRange: [half, width - half], extrapolate: "clamp" }) : finger.x;
  return (
    <>
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: -size / 2, top: -size / 2, width: size, height: size, transform: [{ translateX: finger.x }, { translateY: finger.y }] }}>
        <Animated.View testID="hjm-touch-picker-ring" style={{ flex: 1, borderRadius: size / 2, borderWidth: line, borderColor: background, opacity, transform: [{ scale: ring === "waiting" ? grown : pop }] }} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: -size / 2, top: 0, width: size, alignItems: "center", transform: [{ translateX: across }, { translateY: Animated.add(finger.y, top) }] }}>
        <View style={{ minWidth: badge.size, height: badge.size, paddingHorizontal: spacing.xs, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.full, backgroundColor: background }}>
          <Text variant="body" style={{ color: content, fontWeight: fontWeight.semibold }}>{text}</Text>
        </View>
      </Animated.View>
    </>
  );
}
