import type { ComponentRef } from "react";
import { withAlpha, type ThemeColors } from "@hjmds/design-contracts/colors";
import { easing, motion, radius as radiusTokens } from "@hjmds/design-contracts/foundations";
import { fieldRecipe, resolveFieldFrameState, resolveFieldInsideLabelColor, resolveFieldInsideRadius, type FieldFrameState } from "@hjmds/design-contracts/recipes/base";
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, View, type StyleProp, type TextInput, type TextStyle, type ViewProps, type ViewStyle } from "react-native";
import { FieldErrorRevealContext, FieldInvalidContext } from "./slot-contexts.js";
import { webOnly } from "./web-a11y.js";
import { Text } from "../primitives.js";
import { useHjmNativeTheme } from "../provider.js";

/**
 * The shared Field error announcement (Web: internal/field-error.tsx). Android announces the assertive
 * live region; iOS ignores live regions, so each new or changed error is announced once. Before 1.31
 * only MessageComposer and FieldGroup announced on iOS (2026-10-18), so other field errors were silent.
 */
export function useFieldErrorAnnouncement(error: string | undefined) {
  useEffect(() => { if (error && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(error); }, [error]);
}

/** Tells the Sheet body around the field of an error that comes up. One the field opened with moves nothing. */
export function useFieldErrorReveal(error: string | undefined): RefObject<ComponentRef<typeof Text> | null> {
  const line = useRef<ComponentRef<typeof Text>>(null);
  const reveal = useContext(FieldErrorRevealContext);
  const invalid = Boolean(error);
  const was = useRef(invalid);
  useLayoutEffect(() => {
    if (invalid && !was.current) reveal?.(line.current);
    was.current = invalid;
  }, [invalid, reveal]);
  return line;
}

export function FieldMessage({ error, supportText, descriptionAlign = "start" }: Readonly<{ error?: string; supportText?: string; descriptionAlign?: "start" | "end" }>) {
  const { colors, environment } = useHjmNativeTheme();
  useFieldErrorAnnouncement(error);
  const line = useFieldErrorReveal(error);
  if (!error && !supportText) return null;
  // The hint stays beside an error, as Web (field.md): it is the text that says how to clear it. Native replaced it.
  return <>
    {supportText ? <Text
      style={{ color: colors[fieldRecipe.support.hintColor], ...(descriptionAlign === "end" ? { textAlign: environment.direction === "rtl" ? "left" as const : "right" as const, alignSelf: "stretch" as const } : {}) }}
      tone="muted" variant={fieldRecipe.support.textVariant}>{supportText}</Text> : null}
    {error ? <Text ref={line} accessibilityLiveRegion="assertive" style={{ color: colors[fieldRecipe.support.errorColor] }}
      tone="danger" variant={fieldRecipe.support.textVariant}>{error}</Text> : null}
  </>;
}

/** The one field label (fieldRecipe.label). Select, Combobox and the pickers drew their own at 12, beside TextField's 14. */
export function FieldLabel({ children, required = false, disabledOpacity }: Readonly<{ children: string; required?: boolean; disabledOpacity?: number }>) {
  const { colors } = useHjmNativeTheme();
  return <Text tone="body" variant={fieldRecipe.label.textVariant}
    style={{ color: colors[fieldRecipe.label.color], fontWeight: fieldRecipe.label.fontWeight, ...(disabledOpacity === undefined ? {} : { opacity: disabledOpacity }) }}>
    {children}{required ? " *" : ""}
  </Text>;
}

// Custom Field and built-in text inputs used separate label/support renderers.
// Keep the host control in a slot so its keyboard/ref behavior stays unchanged.
// `disabledOpacity` fades only the label here (fieldRecipe.disabledScope); the caller fades its
// control, and the hint/error message keeps full contrast.
export function NativeFieldFrame({ label, required = false, error, description, descriptionAlign = "start", children, style, groupControl = true, disabledOpacity, frameRef }: Readonly<{
  label?: string; required?: boolean; error?: string; description?: string; descriptionAlign?: "start" | "end";
  children: ReactNode; style?: StyleProp<ViewStyle>; groupControl?: boolean; disabledOpacity?: number; frameRef?: RefObject<ComponentRef<typeof View> | null>;
}>) {
  const message = <FieldMessage descriptionAlign={descriptionAlign} {...(error === undefined ? {} : { error })}
    {...(description === undefined ? {} : { supportText: description })} />;
  return <View ref={frameRef} collapsable={frameRef ? false : undefined} style={[{ gap: fieldRecipe.label.gap }, style]}>
    {label ? <FieldLabel required={required} {...(disabledOpacity === undefined ? {} : { disabledOpacity })}>{label}</FieldLabel> : null}
    {/* Custom Field keeps its direct control children: another View would change
        existing flex placement. Built-in fields retain their grouped support gap. */}
    {groupControl ? <View style={{ gap: fieldRecipe.support.gap }}>{children}{message}</View> : <>{children}{message}</>}
  </View>;
}

/**
 * The field frame's state stroke and focus halo (fieldRecipe.states, fieldRecipe.focusHalo, resolveFieldFrameState),
 * drawn as an overlay so the frame keeps its resting border and never resizes: growing the frame's own border moved
 * the text and grew a one-line field by 2pt whenever focus or validity changed (2026-12-13). Place it last inside the
 * frame with `offset` = minus the frame's border width (an absolute child is placed from the padding edge), or as a
 * sibling over a frame that clips its children with `offset` 0. The halo is an `outline`: it follows the radius, takes
 * no space and is not clipped by the frame, though a scroll container flush against the field still clips it.
 * It fades over the resting border, which never changes colour, so focus arrives as one movement (2026-12-23).
 */
export function FieldStateRing({ color, state, restWidth, radius, offset }: Readonly<{
  /** The resolved `state.border` colour (six-digit hex from the palette). */
  color: string;
  state: FieldFrameState;
  restWidth: number;
  radius: number;
  offset: number;
}>) {
  const active = state.borderWidth > restWidth || state.halo !== null;
  const [opacity] = useState(() => new Animated.Value(active ? 1 : 0));
  const [present, setPresent] = useState(active);
  const wasActive = useRef(active);
  // The ring that is fading out keeps the colour and width it had.
  const drawn = useRef({ color, state });
  if (active) drawn.current = { color, state };
  useEffect(() => {
    if (wasActive.current === active) return;
    wasActive.current = active;
    if (active) setPresent(true);
    Animated.timing(opacity, { toValue: active ? 1 : 0, duration: motion.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true })
      .start(({ finished }) => { if (finished && !active) setPresent(false); });
  }, [active, opacity]);
  useEffect(() => () => opacity.stopAnimation(), [opacity]);
  if (!active && !present) return null;
  const ring = drawn.current;
  return (
    <Animated.View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      testID="hjm-field-state-ring"
      style={{
        position: "absolute",
        top: offset,
        right: offset,
        bottom: offset,
        left: offset,
        borderColor: ring.color,
        borderRadius: radius,
        borderWidth: Math.max(ring.state.borderWidth, restWidth),
        opacity,
        ...(ring.state.halo
          ? { outlineColor: withAlpha(ring.color, ring.state.halo.opacity), outlineOffset: 0, outlineStyle: "solid", outlineWidth: ring.state.halo.width }
          : {}),
      }}
    />
  );
}

/**
 * Line height of a one-line editor. iOS puts the glyphs at the bottom of a taller line instead of its middle, so the
 * text sat below the icons beside it (2026-12-23 captures); the frame already owns the height, so iOS leaves it out.
 */
export function singleLineEditorLineHeight(lineHeight: number): TextStyle {
  return Platform.OS === "ios" ? {} : { lineHeight };
}

type FieldControlFrameInput = Readonly<{
  /** A text editor inside holds focus. Touch triggers (Select, DatePicker, TimePicker) leave it out. */
  focused?: boolean;
  invalid?: boolean;
  minHeight?: number;
  /** Radius role; `md` like every one-line field. */
  radius?: keyof typeof radiusTokens;
  background?: string;
  paddingHorizontal?: number;
  /** A visible label stands inside, over the value (fieldRecipe.inside); draw it with `FieldInsideColumn`. */
  inside?: boolean;
}>;

/**
 * The one box every field-like control draws: a single resting outline around the theme's base surface, the shared
 * height and inset, and the state ring. Nothing inside it adds a divider or a second border (2026-12-23). Put `ring`
 * last inside the element that takes `style`; that element must not clip.
 */
export function useFieldControlFrame({
  focused = false, invalid = false, minHeight = fieldRecipe.minHeight, radius = "md", background, paddingHorizontal = fieldRecipe.paddingHorizontal, inside = false,
}: FieldControlFrameInput = {}): Readonly<{ style: ViewStyle & { paddingHorizontal: number }; ring: ReactNode; labelColor: string; affixMargin: number }> {
  const { colors, environment, tokens } = useHjmNativeTheme();
  const fieldInvalid = useContext(FieldInvalidContext);
  const isInvalid = invalid || fieldInvalid;
  const state = resolveFieldFrameState({ focused, invalid: isInvalid });
  // A shape the caller chose keeps its corner, and a larger size its wider inset.
  const corner = inside && radius === "md" ? resolveFieldInsideRadius(tokens.radius) : tokens.radius[radius];
  return {
    style: {
      alignItems: "center",
      backgroundColor: background ?? colors[fieldRecipe.variants.surface.background],
      borderColor: colors[fieldRecipe.states.idle.border],
      borderRadius: corner,
      borderWidth: fieldRecipe.borderWidth,
      direction: environment.direction,
      flexDirection: "row",
      minHeight: inside ? Math.max(minHeight, fieldRecipe.inside.minHeight) : minHeight,
      paddingHorizontal: inside && paddingHorizontal === fieldRecipe.paddingHorizontal ? fieldRecipe.inside.paddingHorizontal : paddingHorizontal,
      ...(inside ? { paddingVertical: fieldRecipe.inside.paddingVertical } : {}),
    },
    ring: <FieldStateRing color={colors[state.border]} state={state} restWidth={fieldRecipe.borderWidth} radius={corner} offset={-fieldRecipe.borderWidth} />,
    labelColor: colors[resolveFieldInsideLabelColor({ focused, invalid: isInvalid })],
    /** An affix's 44 target lies over the frame's border and padding; within them it drew a taller frame. */
    affixMargin: -(fieldRecipe.borderWidth + (inside ? fieldRecipe.inside.paddingVertical : 0)),
  };
}

/**
 * The label line over the value, between the affixes of a frame that took `inside`. The line is drawn only: the editor
 * or the trigger already carries the label as its accessible name, and reading it here said it twice.
 */
export function FieldInsideColumn({ label, color, required = false, intrinsic = false, children }: Readonly<{
  label: string;
  /** `labelColor` of the frame. */
  color: string;
  required?: boolean;
  /** Keeps the width of the content as the basis, for a trigger that may be sized by it. */
  intrinsic?: boolean;
  children: ReactNode;
}>) {
  const { textVariant, fontWeight } = fieldRecipe.inside.label;
  return <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: intrinsic ? "auto" : 0, minWidth: 0 }}>
    <Text accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      fontRole="ui" variant={textVariant} style={{ color, fontWeight }}>
      {label}{required ? " *" : ""}
    </Text>
    {children}
  </View>;
}

/** A press on the label, the padding or a decorative affix goes to the editor; buttons inside keep their own press. */
export function fieldFramePress(enabled: boolean, editor: RefObject<ComponentRef<typeof TextInput> | null>): ViewProps {
  return enabled ? { onStartShouldSetResponder: () => true, onResponderRelease: () => editor.current?.focus() } : {};
}

/**
 * How far a trailing action's target passes the frame's inset. Its glyph sits in the middle of a 36–44 target, so a
 * target placed inside the inset drew the glyph up to 28 from the frame and one flush with the frame drew it at 12, on
 * fields stacked in one form (2026-12-23 iOS captures). Negative as `marginEnd`, it puts the glyph's end on the inset,
 * where the text begins on the other side, and the target keeps its size.
 */
export function fieldActionOverhang(target: number, glyphSize: number): number {
  return Math.max(0, (target - glyphSize) / 2);
}

/**
 * Caret and selection in the focus colour (fieldRecipe.caret). Spread before the caller's props so a product value
 * still wins. Android paints `selectionColor` as an opaque highlight over the text, so it gets the translucent value
 * and its caret and handles the opaque one; iOS tints caret, handles and highlight from `selectionColor`.
 */
export function fieldCaretProps(colors: ThemeColors): Readonly<{ selectionColor: string; cursorColor?: string; selectionHandleColor?: string }> {
  const caret = colors[fieldRecipe.caret.color];
  return Platform.OS === "android"
    ? { cursorColor: caret, selectionHandleColor: caret, selectionColor: withAlpha(caret, fieldRecipe.caret.highlightOpacity) }
    : { selectionColor: caret };
}

/**
 * The done key above an iOS number pad, labelled with the provider's `keyboardDoneLabel`. Those pads (number-pad,
 * decimal-pad, phone-pad) have no return key, so a number field could only be left by tapping another field
 * (2026-12-16 Utilverse QA). React Native's iOS TextInput already draws a one-button toolbar for exactly these keyboard
 * types once `inputAccessoryViewButtonLabel` is set. Its button is the field's return key: it submits, and blurs only under
 * the default `submitBehavior` (`blurAndSubmit`); a field with `submit` keeps focus and the key does not close the keyboard
 * (2026-12-16 Utilverse QA, a number-pad TextField in a footer). React Native skips the toolbar for every other keyboard
 * and when the caller links its own `inputAccessoryViewID`. The deprecated
 * `InputAccessoryView` component (warned on use since RN 0.88, slated for removal) is not needed for this. Spread before
 * the caller's props so a product's own label still wins.
 */
export function keyboardDoneProps(label: string | undefined): Readonly<{ inputAccessoryViewButtonLabel?: string }> {
  return Platform.OS === "ios" && label !== undefined ? { inputAccessoryViewButtonLabel: label } : {};
}

/**
 * react-native-web leaves the browser's own focus outline on the editor's `<input>`/`<textarea>`, a second rectangle
 * inside the frame that already shows focus (2026-12-13 Utilverse web host). The frame is the focus indicator.
 * `outlineStyle: "none"` is a CSS value React Native's style type does not list, hence the web-only spread.
 */
// `minWidth`: an `<input>` keeps an intrinsic width of about 150 as a flex item, so in a narrower field (two in a row) its
// text ran over the border (2026-12-24 Utilverse player). Native text inputs have no such width.
export const webEditorReset: TextStyle = webOnly({ outlineStyle: "none", minWidth: 0 });
