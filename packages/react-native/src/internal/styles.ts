import { control, fontFamily, nativeElevationFallback, spacing, type ElevationStep } from "@hjmds/design-contracts/foundations";
import {
  Platform,
  StyleSheet,
  type Insets,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

export type SpacingToken = keyof typeof spacing;

/** Native font inheritance stops at Text subtrees (reactnative.dev/docs/text).
 * Resolve the same profile at every editor/raw text host rather than styling a
 * parent View. Keep the neutral UI on its OS default; apps register custom fonts. */
export function resolveNativeFontStyle(
  stack: readonly string[],
  role: "ui" | "code" = "ui",
): Pick<TextStyle, "fontFamily"> {
  const first = stack[0];
  if (first === "ui-monospace" || first === "monospace") {
    return { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" };
  }
  // A CSS generic serif cannot be a Native family name. iOS ships Georgia under that name; Android exposes its system
  // serif only through the generic "serif" family, so a named Latin face such as Georgia would fall back to sans.
  if (first === "ui-serif" || first === "serif") {
    return { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" };
  }
  const neutralUI = role === "ui" && stack.length === fontFamily.ui.length &&
    stack.every((family, index) => family === fontFamily.ui[index]);
  return first === undefined || neutralUI
    ? {}
    : { fontFamily: first };
}

export const minimumTargetStyle = {
  minHeight: control.minTouchTarget,
  minWidth: control.minTouchTarget,
} as const satisfies ViewStyle;

export const minimumTargetHitSlop = {
  top: 4,
  right: 4,
  bottom: 4,
  left: 4,
} as const satisfies Insets;

export type NativeTextScaling = Readonly<{
  mode: "native" | "controlled";
  scale: number;
}>;

export type NativeTextScaleProps = Readonly<{
  allowFontScaling: boolean;
  style: StyleProp<TextStyle>;
}>;

function flattenTextStyle(style: StyleProp<TextStyle>): TextStyle {
  if (Array.isArray(style)) {
    return Object.assign(
      {},
      ...style.map((entry) => flattenTextStyle(entry as StyleProp<TextStyle>)),
    ) as TextStyle;
  }
  return StyleSheet.flatten(style) ?? {};
}

/**
 * Keeps the OS font-scale path untouched until a Provider explicitly owns the
 * value. Controlled scales disable Native multiplication and bake fontSize and
 * lineHeight into the final style exactly once. No accessibility cap is added.
 */
export function resolveNativeTextScaleProps(
  textScaling: NativeTextScaling,
  style: StyleProp<TextStyle>,
  requestedAllowFontScaling?: boolean,
): NativeTextScaleProps {
  if (textScaling.mode === "native") {
    return {
      allowFontScaling: requestedAllowFontScaling ?? true,
      style,
    };
  }

  if (textScaling.scale === 1) {
    return { allowFontScaling: false, style };
  }

  const flattened = flattenTextStyle(style);
  return {
    allowFontScaling: false,
    style: {
      ...flattened,
      ...(typeof flattened.fontSize === "number"
        ? { fontSize: flattened.fontSize * textScaling.scale }
        : {}),
      ...(typeof flattened.lineHeight === "number"
        ? { lineHeight: flattened.lineHeight * textScaling.scale }
        : {}),
    },
  };
}

export function logicalTextAlign(direction: "ltr" | "rtl"): TextStyle["textAlign"] {
  return direction === "rtl" ? "right" : "left";
}

/** Android elevation draws its own shadow and also affects sibling stacking.
 * Keep the legacy host elevation without a profile; a zero-opacity profile must
 * explicitly remove the platform shadow as well as the iOS shadow properties.
 * Modals retain their separate host/positioning order (docs/design-profile.md). */
export function resolveNativeShadowElevation(
  token: Readonly<{ opacity: number; radius: number; offsetY: number }>,
  profiled: boolean,
  fallbackElevation: number,
): Pick<ViewStyle, "elevation"> {
  return { elevation: profiled
    ? token.opacity === 0 ? 0 : Math.max(token.radius, Math.abs(token.offsetY))
    : fallbackElevation };
}

type ShadowToken = Readonly<{ color: string; opacity: number; radius: number; offsetY: number }>;

/** Public `elevation` step → iOS shadow + Android elevation from the (profile-aware) shadow tokens; `none` → no style. */
export function resolveNativeElevationStyle(
  step: ElevationStep,
  shadows: Readonly<Record<Exclude<ElevationStep, "none">, ShadowToken>>,
  profiled: boolean,
): ViewStyle | undefined {
  if (step === "none") return undefined;
  const token = shadows[step];
  return {
    ...resolveNativeShadowElevation(token, profiled, nativeElevationFallback[step]),
    shadowColor: token.color,
    shadowOffset: { width: 0, height: token.offsetY },
    shadowOpacity: token.opacity,
    shadowRadius: token.radius,
  };
}

/** One shadow layer given as numbers: a control thumb (thumbContract) or the card lift (cardRecipe.lift.native). */
export function resolveNativeThumbStyle(shadow: Readonly<{ color: string; opacity: number; radius: number; offsetY: number; elevation: number }>): ViewStyle {
  return {
    elevation: shadow.elevation,
    shadowColor: shadow.color,
    shadowOffset: { width: 0, height: shadow.offsetY },
    shadowOpacity: shadow.opacity,
    shadowRadius: shadow.radius,
  };
}
