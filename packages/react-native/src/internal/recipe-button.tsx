import type { ComponentRef } from "react";
import {
  isLargeTextScale,
  visibleControlHeight,
} from "@hjmds/design-contracts/components/design-system-provider";
import { control, glyph, spacing } from "@hjmds/design-contracts/foundations";
import {
  buttonRecipe,
  resolveButtonColors,
  resolveButtonDepth,
  resolveButtonEdgeOverhang,
  resolveButtonLabelLines,
  resolveButtonRadius,
  resolveDefaultButtonShape,
} from "@hjmds/design-contracts/recipes/base";
import { Children, forwardRef, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  View,
  type View as NativeView,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import Check from "lucide-react-native/icons/check";

import { Text } from "../primitives.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./glyph-appearance.js";
import { useHjmNativeTheme } from "../provider.js";
import { useHaptics } from "./haptics.js";
import { LucideGlyph } from "./lucide-glyph.js";
import { PressableSurface, resolvePressTarget } from "./pressable-surface.js";
import { SwapLayer } from "./swap-layer.js";

import type { ButtonProps } from "../actions.js";
import { settleValue } from "./settle-value.js";
import { DangerActionContext } from "./slot-contexts.js";
// Only HJM recipe compositions may override painting; package exports hide this module from products.
type RecipeButtonProps = ButtonProps &
  Readonly<{
    style?: StyleProp<ViewStyle>;
    labelStyle?: StyleProp<TextStyle>;
    /** Which half of a joined control this is: the corners toward the other half are square. */
    half?: "start" | "end";
  }>;
// React Native cannot render a raw string outside <Text>. JSX such as `{count} shared` or
// `Filter{suffix}` produces an array of strings/numbers, which the single-string check used to miss,
// so the label rendered bare inside Pressable and crashed ("Text strings must be rendered within a
// <Text> component", Showcase 2026-10-06). Joining keeps the same Text, wrapping cap and accessible
// name as a single string, matching Web where mixed text children already work. Children that
// contain elements still render as-is.
function joinTextChildren(children: ReactNode): ReactNode {
  if (!Array.isArray(children)) return children;
  const parts = Children.toArray(children);
  return parts.length > 0 && parts.every((part) => typeof part === "string" || typeof part === "number")
    ? parts.join("")
    : children;
}

// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export const RecipeButton: ReturnType<typeof forwardRef<ComponentRef<typeof NativeView>, RecipeButtonProps>> = forwardRef<ComponentRef<typeof NativeView>, RecipeButtonProps>(
  function RecipeButton(
    {
      children,
      tone = buttonRecipe.defaults.tone,
      size = buttonRecipe.defaults.size,
      shape: suppliedShape,
      appearance: suppliedAppearance,
      align = buttonRecipe.defaults.align,
      selected,
      disabled = false,
      loading = false,
      completion,
      disableWhileLoading = false,
      growWithContent = false,
      loadingLabel,
      leading,
      trailing,
      edge,
      fullWidth = false,
      hitSlop,
      pressMotion,
      layoutStyle,
      style,
      labelStyle,
      half,

      renderLoadingIndicator,
      accessibilityLabel,
      accessibilityState,
      onPress,
      onLongPress,
      onPressIn,
      onPressOut,
      ...props
    }: RecipeButtonProps,
    ref,
  ) {
    const { colors, environment, tokens, textScaling, designProfile } = useHjmNativeTheme();
    const shape = suppliedShape ?? designProfile?.controls?.button?.shape ?? resolveDefaultButtonShape(tokens.radius);
    const appearance = suppliedAppearance ?? designProfile?.controls?.button?.appearance ?? buttonRecipe.defaults.appearance;
    const depth = resolveButtonDepth(appearance, tone, size);
    const sideColor = tone === "secondary" ? colors.borderControl : tone === "outline" ? colors.border : tone === "danger" ? colors.dangerFill : colors.primary;
    const [pressOffset] = useState(() => new Animated.Value(0));
    useEffect(() => { settleValue(pressOffset, 0); }, [pressOffset, depth, disabled, loading]);
    useEffect(() => () => pressOffset.stopAnimation(), [pressOffset]);
    const moveFace = (offset: number) => {
      pressOffset.stopAnimation();
      Animated.timing(pressOffset, { toValue: offset, duration: environment.reducedMotion ? 0 : buttonRecipe.raised.settleDuration, useNativeDriver: true }).start();
    };
    const labelLines = resolveButtonLabelLines(
      isLargeTextScale(environment.textScale),
    );
    const inactive = disabled && !loading;
    const unavailable = inactive || (loading && disableWhileLoading);
    // Preserve the idle content's measured width while the pending label remains the accessible name.
    const content = joinTextChildren(children);
    const textContent = typeof content === "string" || typeof content === "number";
    if (completion && (!completion.label.trim() || typeof completion.confirmed !== "boolean" || !textContent)) {
      throw new TypeError("Button completion requires a nonempty label, a boolean confirmed value and text-only children");
    }
    const completed = completion?.confirmed === true && !loading;
    const haptics = useHaptics();
    const wasCompleted = useRef(completed);
    useEffect(() => {
      if (completed && !wasCompleted.current) haptics("success");
      wasCompleted.current = completed;
    }, [completed, haptics]);
    const announcedContent = loading && loadingLabel !== undefined ? loadingLabel : completed ? completion.label : content;
    if (content === undefined || content === null || content === false) {
      throw new TypeError("Button requires children");
    }
    const toneContract = buttonRecipe.tones[tone];
    const edgeOverhang = edge === undefined ? 0 : resolveButtonEdgeOverhang(tone, size);
    const sizeContract = buttonRecipe.sizes[size];
    const inDangerAction = useContext(DangerActionContext);
    const ownPaint = resolveButtonColors(tone, colors, environment.theme, selected === true);
    // On a danger Notice brand or grey copy reads as a stray link, and a weak tint does not show, so that one takes the
    // page's plate.
    const paint = inDangerAction && (tone === "ghost" || tone === "weak" || tone === "link")
      ? { ...ownPaint, content: colors.danger, background: tone === "weak" ? colors.surface : ownPaint.background }
      : ownPaint;
    const contentColor = paint.content;
    const corners: ViewStyle = {
      borderRadius: resolveButtonRadius(shape, size, tokens.radius),
      ...(half === "start" ? { borderTopEndRadius: 0, borderBottomEndRadius: 0 } : {}),
      ...(half === "end" ? { borderTopStartRadius: 0, borderBottomStartRadius: 0 } : {}),
    };
    const paddingHorizontal = toneContract.paddingHorizontal ?? sizeContract.paddingHorizontal;
    const visibleHeight = visibleControlHeight(
      sizeContract.height,
      environment.minimumVisualTarget,
    );
    // Yoga has no intrinsic overlapping grid. Hidden flow labels supply the maximum
    // width; a recipe-height slot exists before their first native measurement.
    const measurementKey = completion ? JSON.stringify([content, completion.label, size, tokens.fontFamily, tokens.typography[sizeContract.textVariant], environment.textScale, labelStyle]) : "";
    const [labelMeasurements, setLabelMeasurements] = useState<{ key: string; idle: number; complete: number }>({ key: "", idle: 0, complete: 0 });
    const labelMetric = tokens.typography[sizeContract.textVariant];
    const initialSlotHeight = labelMetric.lineHeight * textScaling.scale * (labelLines ?? 1);
    const measured = labelMeasurements.key === measurementKey ? Math.max(labelMeasurements.idle, labelMeasurements.complete) : 0;
    const slotHeight = Math.max(initialSlotHeight, measured);
    const measureLabel = (label: "idle" | "complete", height: number) => {
      setLabelMeasurements(previous => {
        const current = previous.key === measurementKey ? previous : { key: measurementKey, idle: 0, complete: 0 };
        return current[label] === height ? current : { ...current, [label]: height };
      });
    };
    const row = { alignItems: "center", flexDirection: "row", gap: spacing.xs, justifyContent: buttonRecipe.aligns[align] } as const;
    const label = (text: ReactNode, extra?: TextStyle, onLayout?: (event: LayoutChangeEvent) => void) => (
      <Text
        fontRole="ui"
        align={align === "leading" ? "auto" : "center"}
        emphasis="medium"
        variant={sizeContract.textVariant}
        // Wrap up to the recipe's cap instead of the single line RN gives by
        // default; the cap lifts under large text (buttonRecipe.label).
        {...(labelLines === null ? {} : { numberOfLines: labelLines })}
        {...(onLayout === undefined ? {} : { onLayout })}
        style={[{ color: contentColor, flexShrink: 1, minWidth: 0 }, labelStyle, extra]}
      >
        {text}
      </Text>
    );
    const check = <LucideGlyph icon={Check} size={glyph[sizeContract.glyph]} color={contentColor} strokeWidth={2.5} />;
    // A bare glyph in leading/trailing or as the content takes the label's colour and the size's glyph edge
    // (useGlyphAppearance); a glyph given its own colour or size keeps it. The idle row always stays in the layout, so
    // the button never changes width while the spinner or the result covers it.
    const slots = <GlyphAppearanceProvider color={contentColor} size={glyph[sizeContract.glyph]}><IconInkProvider color={contentColor}>
        <SwapLayer shown={!loading && !completed} style={[row, { flexGrow: 1, flexShrink: 1, minWidth: 0 }]}>
          {leading}
          {completion ? <View style={{ flexShrink: 1, minWidth: 0, height: slotHeight }}>
            <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 0, opacity: 0 }}>
              {label(content, { flexShrink: 0 }, event => measureLabel("idle", event.nativeEvent.layout.height))}
              <View style={[row, { flexShrink: 0 }]}>
                {check}
                {label(completion.label, undefined, event => measureLabel("complete", event.nativeEvent.layout.height))}
              </View>
            </View>
            <View pointerEvents="none" style={{ position: "absolute", inset: 0, justifyContent: "center" }}>{label(content, { flexShrink: 0 })}</View>
          </View> : textContent ? label(content) : content}
          {trailing}
        </SwapLayer>
        {completion ? <SwapLayer shown={completed} unmountHidden style={[row, { position: "absolute", inset: 0, paddingHorizontal }]}>
          {check}
          {label(completion.label)}
        </SwapLayer> : null}
        <SwapLayer shown={loading} unmountHidden style={{ alignItems: "center", bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 }}>
          {renderLoadingIndicator?.({ color: contentColor, size: "small" }) ?? <ActivityIndicator color={contentColor} size="small" />}
        </SwapLayer>
    </IconInkProvider></GlyphAppearanceProvider>;
    const faceStyle: ViewStyle = {
      alignItems: "center",
      backgroundColor: paint.background ?? "transparent",
      borderColor: paint.border ?? "transparent",
      ...corners,
      borderWidth: buttonRecipe.frameBorderWidth,
      direction: environment.direction,
      flexDirection: "row",
      // Wrapped labels need their intrinsic height, especially when large text
      // lifts the line cap. Fixed recipe height clipped the independent 2x fixture.
      ...(growWithContent || textContent ? {} : { height: visibleHeight }),
      minHeight: visibleHeight,
      minWidth: control.minTouchTarget,
      paddingHorizontal,
    };
    // Stretch alone fills a column's cross axis, but becomes height in Card's row of actions.
    // fullWidth is explicitly the parent width in every host (button usage contract).
    const widthStyle = fullWidth ? { width: "100%" as const, alignSelf: "stretch" as const } : {};
    return (
      <PressableSurface
        {...props}
        // A raised button already answers by sinking.
        press={depth > 0 ? "none" : resolvePressTarget(pressMotion, fullWidth ? buttonRecipe.press.fullWidthScale : buttonRecipe.press.scale)}
        feedback={!loading}
        layoutStyle={layoutStyle}
        ref={ref}
        accessibilityLabel={
          accessibilityLabel ??
          (typeof announcedContent === "string" ? announcedContent : undefined)
        }
        accessibilityRole="button"
        accessibilityState={{
          ...accessibilityState,
          ...(selected === undefined ? {} : { selected }),
          disabled: disabled || loading,
          busy: loading || accessibilityState?.busy === true,
        }}
        disabled={unavailable}
        hitSlop={
          hitSlop ??
          (sizeContract.hitSlop > 0 ? sizeContract.hitSlop : undefined)
        }
        onPressIn={event => { if (!disabled && !loading && depth > 0) moveFace(depth); onPressIn?.(event); }}
        onPressOut={event => { if (depth > 0) moveFace(0); onPressOut?.(event); }}
        onPress={loading ? () => undefined : onPress}
        onLongPress={loading ? () => undefined : onLongPress}
        style={({ pressed }) => depth > 0 ? [
          { paddingBottom: depth, backgroundColor: sideColor, ...corners, opacity: inactive ? buttonRecipe.opacity.disabled : 1, ...widthStyle }, style,
        ] : [
          faceStyle,
          {
            opacity: inactive ? buttonRecipe.opacity.disabled : pressed ? buttonRecipe.opacity.pressed : 1,
            // Edge alignment (resolveButtonEdgeOverhang): a frameless button overhangs by its padding and transparent frame.
            ...(edgeOverhang > 0 && edge !== "end" ? { marginStart: -edgeOverhang } : {}),
            ...(edgeOverhang > 0 && edge !== "start" ? { marginEnd: -edgeOverhang } : {}),
            ...widthStyle,
          },
          style,
        ]}
      >
        {depth > 0 ? <>
          <View pointerEvents="none" style={{ position: "absolute", inset: 0, ...corners, backgroundColor: "#000000", opacity: buttonRecipe.raised.sideShade }} />
          {/* Fills a button stretched to its neighbour's height (a two-line label beside it). */}
          <Animated.View style={[faceStyle, { flexGrow: 1, transform: [{ translateY: pressOffset }] }]}>{slots}</Animated.View>
        </> : slots}
      </PressableSurface>
    );
  },
);
