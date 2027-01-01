import { flapTextRecipe, isFlapSeparator, resolveFlapCells, resolveFlapDelays, type FlapTextAppearance, type FlapTextColor, type FlapTextMetrics, type FlapTextSize } from "@hjmds/design-contracts/components/flap-text";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { fontWeight } from "@hjmds/design-contracts/foundations";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text as NativeText, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { FlapTextAppearance, FlapTextSize };
export type FlapTextCell = Readonly<{ char: string; index: number; width: number; height: number; fontSize: number }>;
export type FlapTextProps = Readonly<{
  /** A few characters: a time, a score, a code. One cell each; a colon stands between leaves. */
  value: string;
  /** Least number of cells. The ones after the value stay blank; a longer value is not cut. */
  length?: number;
  size?: FlapTextSize;
  /** The product's board colors. Without it the board takes the theme's. */
  appearance?: FlapTextAppearance;
  /** Draws the character that falls. The leaf behind it is colored with `appearance`. */
  renderCell?: (cell: FlapTextCell) => ReactNode;
  /** The whole board's name, such as "07:45 departure". Default: the value. */
  accessibilityLabel?: string;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
// Numbers of their own, so a leaf does not carry the whole recipe to the UI thread.
const { angle, duration, opacity: startOpacity, perspective } = flapTextRecipe.fall;
type Colors = Readonly<Record<FlapTextColor, string>>;

/** FlapText (beta): a split-flap board for a short value that changes now and then. Display only. */
export function FlapText({ value, length, size = flapTextRecipe.defaults.size, appearance, renderCell, accessibilityLabel, layoutStyle }: FlapTextProps) {
  const { environment, palette } = useHjmNativeTheme();
  const osReduced = useReducedMotion();
  const reduced = osReduced || environment.reducedMotion;
  const metrics: FlapTextMetrics = flapTextRecipe.sizes[size];
  const color = (key: FlapTextColor) => appearance?.[key] ?? resolveColorReference(flapTextRecipe.colors[key], palette);
  const colors: Colors = { ink: color("ink"), leaf: color("leaf"), leafUpper: color("leafUpper"), hinge: color("hinge"), edge: color("edge") };
  const cells = resolveFlapCells(value, length);
  // A new board starts blank, so its first value falls in too.
  const [shown, setShown] = useState(() => ({ cells, delays: resolveFlapDelays([], cells) }));
  if (shown.cells.join("") !== cells.join("")) setShown({ cells, delays: resolveFlapDelays(shown.cells, cells) });
  const name = (accessibilityLabel ?? value).trim();
  return <View accessible={name !== ""} accessibilityRole="text" accessibilityLabel={name} style={[styles.place, layoutStyle]}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.row, { gap: metrics.gap }]}>
      {cells.map((char, index) => isFlapSeparator(char) ? <Separator key={index} metrics={metrics} ink={colors.ink} />
        : <Flap key={index} char={char} delay={reduced ? null : shown.delays[index] ?? null} metrics={metrics} colors={colors}>
          {renderCell?.({ char, index, width: metrics.width, height: metrics.height, fontSize: metrics.fontSize })}
        </Flap>)}
    </View>
  </View>;
}

function Separator({ metrics: { separator }, ink }: Readonly<{ metrics: FlapTextMetrics; ink: string }>) {
  const dot = { width: separator.dot, height: separator.dot, borderRadius: separator.dot / 2, backgroundColor: ink };
  return <View style={{ width: separator.width, gap: separator.gap, alignItems: "center" }}><View style={dot} /><View style={dot} /></View>;
}

function Flap({ char, delay, metrics, colors, children }: Readonly<{ char: string; delay: number | null; metrics: FlapTextMetrics; colors: Colors; children?: ReactNode }>) {
  const { tokens } = useHjmNativeTheme();
  const face = useHjmTextFace({ weight: fontWeight.bold });
  const fall = useSharedValue(delay === null ? 1 : 0);
  // Only a new character turns the leaf: the delay belongs to that change, and a later render must not play it again.
  useLayoutEffect(() => {
    if (delay === null) { fall.value = 1; return; }
    fall.value = 0;
    fall.value = withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.cubic) }));
  }, [char]);
  const falling = useAnimatedStyle(() => ({
    opacity: startOpacity + fall.value * (1 - startOpacity),
    transform: [{ perspective }, { rotateX: `${(1 - fall.value) * angle}deg` }],
  }));
  return <View style={[styles.flap, { width: metrics.width, height: metrics.height, borderRadius: tokens.radius.sm, borderColor: colors.edge, backgroundColor: colors.leaf }]}>
    <View style={[styles.upper, { backgroundColor: colors.leafUpper }]} />
    <Animated.View style={falling}>
      {children ?? <NativeText allowFontScaling={false} style={[face, styles.char, { color: colors.ink, fontSize: metrics.fontSize, lineHeight: metrics.height }]}>{char}</NativeText>}
    </Animated.View>
    <View style={[styles.hinge, { backgroundColor: colors.hinge }]} />
  </View>;
}

const styles = StyleSheet.create({
  place: { alignSelf: "flex-start" },
  // Times, scores and codes read left to right in every language.
  row: { flexDirection: "row", alignItems: "center", direction: "ltr" },
  flap: { borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  upper: { position: "absolute", top: 0, left: 0, right: 0, height: "50%" },
  hinge: { position: "absolute", left: 0, right: 0, top: "50%", height: flapTextRecipe.hinge, marginTop: -flapTextRecipe.hinge / 2 },
  char: { textAlign: "center", includeFontPadding: false, fontVariant: ["tabular-nums"] },
});
