import { refreshingContentRecipe, validateRefreshingContent } from "@hjmds/design-contracts/components/refreshing-content";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { motionCurve } from "./internal/overlay-motion.js";
import { Stack, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type RefreshingContentProps = Readonly<{
  /** Newer data is on its way for content that is already shown. The first load is a Skeleton, a failure a notice. */
  refreshing: boolean;
  /** Announced when the wait becomes visible ("Updating match details"). */
  refreshingLabel: string;
  /** When the shown data is from ("As of 10:20 AM"). Stays at full strength. */
  asOf?: string;
  children: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Keeps content readable and pressable while it refreshes, only fainter; a quick reply changes nothing on screen. */
export function RefreshingContent({ refreshing, refreshingLabel, asOf, children, layoutStyle }: RefreshingContentProps) {
  validateRefreshingContent({ refreshingLabel, asOf });
  const recipe = refreshingContentRecipe;
  const { environment, palette } = useHjmNativeTheme();
  const opacity = useRef(new Animated.Value(1)).current;
  const latest = useRef({ label: refreshingLabel, reduced: environment.reducedMotion });
  latest.current = { label: refreshingLabel, reduced: environment.reducedMotion };
  useEffect(() => {
    const show = (value: number) => {
      if (latest.current.reduced) { opacity.setValue(value); return; }
      Animated.timing(opacity, { toValue: value, duration: recipe.duration, easing: motionCurve(recipe.easing), useNativeDriver: true }).start();
    };
    if (!refreshing) return;
    let shown = false;
    const timer = setTimeout(() => {
      shown = true;
      show(recipe.opacity);
      AccessibilityInfo.announceForAccessibilityWithOptions(latest.current.label, { queue: true });
    }, recipe.delay);
    return () => { clearTimeout(timer); if (shown) { opacity.stopAnimation(); show(1); } };
  }, [refreshing, opacity]);
  return (
    <Stack gap={recipe.gap} {...(layoutStyle === undefined ? {} : { layoutStyle })}>
      {asOf === undefined ? null : <Text variant={recipe.asOf.textVariant} color={resolveColorReference(recipe.asOf.color, palette)}>{asOf}</Text>}
      <Animated.View testID="hjm-refreshing-content" accessibilityState={{ busy: refreshing }} style={{ opacity }}>{children}</Animated.View>
    </Stack>
  );
}
