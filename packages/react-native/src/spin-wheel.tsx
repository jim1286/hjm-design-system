import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from "react";
import { Animated, AppState, Easing, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import Triangle from "lucide-react-native/icons/triangle";
import { arcPath } from "@hjmds/design-contracts/components/chart";
import { resolveCellGridCategoryColors } from "@hjmds/design-contracts/components/cell-grid";
import { resolveSpinWheelRest, resolveSpinWheelSlices, resolveSpinWheelTarget, spinWheelRecipe, type SpinWheelItem } from "@hjmds/design-contracts/components/spin-wheel";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import { settleValue } from "./internal/settle-value.js";

export type { SpinWheelItem };
export type SpinWheelProps = Readonly<{
  /** Accessible name of the wheel. The product announces the result. */
  label: string;
  /** 2–24 slices, clockwise from the pointer. */
  items: readonly SpinWheelItem[];
  /** The result the product already drew, or `null` before the first spin. */
  resultId: string | null;
  /** A new key spins the wheel to `resultId`. The first key rests there without a spin. */
  spinKey: string;
  /** Once each spin stops (at once when it does not animate): show the result and play the haptic here, not before. */
  onSettle?: () => void;
  /** `none` lands at once. */
  motion?: "system" | "none";
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * SpinWheel (beta): named slices that turn and stop with the drawn result under the pointer. The product decides the
 * result and stores it; the wheel only shows it. Reduced motion, `motion="none"` and an inactive app land at once.
 */
export function SpinWheel({ label, items, resultId, spinKey, onSettle, motion = "system", layoutStyle }: SpinWheelProps) {
  const { colors, environment } = useHjmNativeTheme();
  const slices = resolveSpinWheelSlices(items);
  const rest = resolveSpinWheelRest(slices, resultId, spinKey);
  // Read before the first paint: from onLayout alone only the pointer was drawn at first (2026-12-23).
  const wheelRef = useRef<ComponentRef<typeof View>>(null);
  const { width: measuredSize, onWidthLayout } = useContainerWidth(wheelRef, undefined);
  const size = measuredSize ?? 0;
  // Degrees, never wrapped while turning; the interpolation below extrapolates past one turn.
  const [rotation] = useState(() => new Animated.Value(rest ?? 0));
  const resting = useRef(rest ?? 0);
  const played = useRef(spinKey);
  const settle = useRef(onSettle);
  settle.current = onSettle;
  const spinning = useRef(false);
  // Where the result rests now. Items added or removed during a spin move its slice, so the landing reads this and not the
  // angle the spin started for, which would leave the pointer on another result.
  const latestRest = useRef(rest);
  latestRest.current = rest;
  const running = useRef<Readonly<{ stop: () => void; land: () => void }> | null>(null);

  useLayoutEffect(() => {
    if (played.current === spinKey) {
      // The items changed at rest (one was removed or renamed): the wheel is redrawn with the result still on top.
      if (!spinning.current && rest !== null) { resting.current = rest; settleValue(rotation, rest); }
      return;
    }
    played.current = spinKey;
    if (rest === null) return;
    let done = false;
    const land = () => {
      if (done) return;
      done = true;
      spinning.current = false;
      const at = latestRest.current ?? rest;
      resting.current = at;
      settleValue(rotation, at);
      settle.current?.();
    };
    if (environment.reducedMotion || motion === "none" || AppState.currentState !== "active") { land(); return; }
    spinning.current = true;
    const animation = Animated.timing(rotation, {
      toValue: resolveSpinWheelTarget(resting.current, rest), duration: spinWheelRecipe.durationMs,
      easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished) land(); });
    running.current = { stop: () => animation.stop(), land };
  }, [spinKey, rest, rotation, environment.reducedMotion, motion]);

  useEffect(() => {
    // Leaving the app lands the result: a wheel stopped halfway would point at a slice nobody drew.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" && spinning.current) { running.current?.stop(); running.current?.land(); }
    });
    return () => { subscription.remove(); running.current?.stop(); };
  }, []);

  const radius = size / 2;
  const { from, to } = spinWheelRecipe.label;
  const labelWidth = radius * (to - from);
  const rotate = rotation.interpolate({ inputRange: [0, 360], outputRange: ["0deg", "360deg"] });
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}
      style={[{ alignSelf: "center", width: "100%", maxWidth: spinWheelRecipe.maxSize, paddingTop: spinWheelRecipe.pointer / 2 }, layoutStyle]}>
      <View ref={wheelRef} style={{ width: "100%", aspectRatio: 1 }} onLayout={(event) => onWidthLayout(event.nativeEvent.layout.width)}>
        {size > 0 ? (
          // Labels stand at computed physical places over the drawn slices, which do not mirror (PhysicalLayer).
          <Animated.View pointerEvents="none" style={{ width: size, height: size, direction: "ltr", transform: [{ rotate }] }}>
            {/* Percentages: react-native-svg cuts a numeric size to an integer, and the slices' edge reaches the measured one. */}
            <Svg width="100%" height="100%">
              {slices.map((slice) => (
                <Path key={slice.id} d={arcPath(radius, radius, radius - 1, 0, slice.startAngle * Math.PI / 180, slice.endAngle * Math.PI / 180)}
                  fill={resolveCellGridCategoryColors(slice.tone, environment.theme, colors).background} stroke={colors.surface} strokeWidth={2} />
              ))}
              <Circle cx={radius} cy={radius} r={radius * spinWheelRecipe.hub} fill={colors.surface} />
            </Svg>
            {slices.map((slice) => {
              // Text runs outwards along the middle of its slice; -90 because 0° is 12 o'clock and text runs to 3.
              const angle = (slice.midAngle - 90) * Math.PI / 180;
              const middle = radius * (from + to) / 2;
              return (
                <View key={slice.id} style={{ position: "absolute", left: radius + Math.cos(angle) * middle - labelWidth / 2, top: radius + Math.sin(angle) * middle - 16,
                  width: labelWidth, height: 32, justifyContent: "center", transform: [{ rotate: `${slice.midAngle - 90}deg` }] }}>
                  <Text variant={slices.length > 12 ? "caption" : slices.length > 6 ? "label" : "title"} align="end" numberOfLines={1}
                    color={resolveCellGridCategoryColors(slice.tone, environment.theme, colors).content}>{slice.label}</Text>
                </View>
              );
            })}
          </Animated.View>
        ) : null}
        <View pointerEvents="none" style={{ position: "absolute", top: -spinWheelRecipe.pointer / 2, left: 0, right: 0, alignItems: "center", transform: [{ rotate: "180deg" }] }}>
          <Triangle size={spinWheelRecipe.pointer} color={colors.surface} fill={colors.textBody} strokeWidth={2} />
        </View>
      </View>
    </View>
  );
}
