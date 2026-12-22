import { canTransitionDigits, digitTransitionRecipe, resolveDigitTransition } from "@hjmds/design-contracts/numeric-transition";
import type { TextVariant } from "@hjmds/design-contracts/foundations";
import { statisticRecipe } from "@hjmds/design-contracts/recipes";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, AppState, View, type TextStyle } from "react-native";
import { Statistic, type StatisticProps } from "./data-display.js";
import { motionCurve } from "./internal/overlay-motion.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type AnimatedStatisticProps = Omit<StatisticProps, "descriptor" | "renderValue"> & Readonly<{
  descriptor: Omit<StatisticProps["descriptor"], "value">;
  value: number;
  /** Explicit locale keeps formatting deterministic. */
  locale: string;
  format?: Intl.NumberFormatOptions;
  /** `false` for a value that changes by itself every second or so (a clock, a live price): only a result moves. */
  animated?: boolean;
}>;

/** A result whose changed digits move, as NumberFlow does on Web. Statistic owns the one spoken, final value. */
export function AnimatedStatistic({ descriptor, value, locale, format, animated = true, ...props }: AnimatedStatisticProps) {
  if (!Number.isFinite(value)) throw new TypeError("AnimatedStatistic value must be finite");
  const text = new Intl.NumberFormat(locale, format).format(value);
  return <Statistic {...props} descriptor={{ ...descriptor, value: text }}
    renderValue={(shown, appearance) => <Digits text={shown} value={value} animated={animated} density={props.density ?? "comfortable"} {...appearance} />} />;
}

function Digits({ text, value, animated, density, variant, style }: Readonly<{ text: string; value: number; animated: boolean; density: NonNullable<StatisticProps["density"]>; variant: TextVariant; style: TextStyle }>) {
  const { environment } = useHjmNativeTheme();
  const progress = useRef(new Animated.Value(1)).current;
  const shown = useRef({ text, value });
  const [from, setFrom] = useState<Readonly<{ text: string; to: string; rising: boolean }> | null>(null);
  const still = !animated || environment.reducedMotion || environment.direction === "rtl";
  useLayoutEffect(() => {
    const previous = shown.current;
    shown.current = { text, value };
    if (previous.text === text) return;
    if (still || AppState.currentState !== "active" || !canTransitionDigits(previous.text, text)) { setFrom(null); return; }
    setFrom({ text: previous.text, to: text, rising: value > previous.value });
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: digitTransitionRecipe.duration, easing: motionCurve(digitTransitionRecipe.easing), useNativeDriver: true });
    animation.start(({ finished }) => { if (finished) setFrom(null); });
    const subscription = AppState.addEventListener("change", (state) => { if (state !== "active") { animation.stop(); setFrom(null); } });
    return () => { animation.stop(); subscription.remove(); };
  }, [text]);
  // Reduced motion turned on mid-way lands the value.
  useEffect(() => { if (still) setFrom(null); }, [still]);
  // `to` guards the render between a new text and its layout effect.
  const fit = statisticRecipe.density[density].fitValue;
  if (from === null || from.to !== text) return (
    <Text accessible={false} variant={variant} style={style} {...(fit ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: fit.minimumFontScale } : {})}>{text}</Text>
  );
  const travel = digitTransitionRecipe.distance * (from.rising ? 1 : -1);
  const glyph = (character: string) => <Text accessible={false} variant={variant} style={style}>{character}</Text>;
  return (
    <View accessible={false} testID="hjm-digits" style={{ flexDirection: "row" }}>
      {resolveDigitTransition(from.text, text).map(({ place, previous, current }) => {
        // A dropped leading digit leaves at once: a cell with nothing in the flow would take the row's text baseline.
        if (current === null) return null;
        if (previous === current) return <View key={place}>{glyph(current)}</View>;
        return (
          <View key={place} testID="hjm-digit-moving">
            <Animated.View style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) }] }}>{glyph(current)}</Animated.View>
            {previous === null ? null : (
              // Out of the flow, so the row already has the new value's width.
              <Animated.View style={{ position: "absolute", top: 0, end: 0, opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -travel] }) }] }}>{glyph(previous)}</Animated.View>
            )}
          </View>
        );
      })}
    </View>
  );
}
