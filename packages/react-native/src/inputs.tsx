import type { ComponentRef } from "react";
import { Button } from "./actions.js";
import { useInitialFocusTarget } from "./internal/initial-focus.js";
import { setInputVisibilityFrame } from "./internal/field-visibility.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { GlyphAppearanceContext, GlyphAppearanceProvider, IconInkContext, IconInkProvider } from "./internal/glyph-appearance.js";
import { InheritedTextColorContext } from "./internal/text-colors.js";
import { SelectionMark } from "./internal/selection-mark.js";
import { PhysicalLayer } from "./internal/physical-layer.js";
import { useHaptics } from "./internal/haptics.js";
import { RailChipWidthContext } from "./internal/rail-chip.js";
import { physicalScrollOffset, readingScrollOffset, scrollToX } from "./internal/reading-scroll.js";
import { useSelectionIndicator, type SelectionRect } from "./internal/selection-indicator.js";
import { PressableSurface, resolvePressTarget, type PressMotion } from "./internal/pressable-surface.js";
import {
  FieldMessage,
  FieldStateRing,
  NativeFieldFrame,
  fieldCaretProps,
  keyboardDoneProps,
  useFieldErrorAnnouncement,
  useFieldErrorReveal,
  singleLineEditorLineHeight,
  useFieldControlFrame,
  webEditorReset,
  fieldActionOverhang,
  FieldInsideColumn,
  fieldFramePress,
} from "./internal/field-frame.js";
import type { FieldPrivateProps } from "./internal/field-private.js";
import { HELD_TEXT_APPLY_MS, wasMadeOnHeldText, type HeldText } from "./internal/held-text.js";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  control,
  glyph,
  opacity as opacityToken,
  spacing,
  spring,
  typography,
} from "@hjmds/design-contracts/foundations";
import {
  fieldRecipe,
  resolveFieldFrameState,
  type FieldAlign,
  type FieldShape,
  type FieldVariant,
} from "@hjmds/design-contracts/recipes/base";
import {
  chipRecipe,
  searchFieldRecipe,
  resolveSegmentedThumb,
  segmentedControlRecipe,
  resolveOptionCorners,
  selectionControlRecipe,
  selectionGroupRecipe,
  resolveSwitchThumbColor,
  switchRecipe,
  type ChipSize,
  type SearchFieldSize,
  type SegmentedControlSize,
  type SelectionControlPresentation,
  type SelectionGroupOverflow,
  type SelectionGroupSurface,
  type SelectionControlSize,
  type SwitchSize,
  type SwitchPresentation,
} from "@hjmds/design-contracts/recipes";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import {
  passwordFieldRecipe,
  resolvePasswordFieldDescriptor,
  type PasswordFieldAutofillHint,
  type PasswordFieldSize,
} from "@hjmds/design-contracts/components/password-field";
import {
  getOtpFieldSlotValues,
  otpFieldRecipe,
  resolveOtpFieldValue,
  type OtpFieldSize,
  type OtpFieldPresentation,
} from "@hjmds/design-contracts/components/otp-field";
import {
  characterCountRecipe,
  resolveCharacterCount,
  resolveCharacterCountMaxLength,
  shouldAnnounceCharacterCount,
  type CharacterCountOptions,
  type CharacterCountState,
  type CharacterCountStatus,
} from "@hjmds/design-contracts/character-count";
import {
  getCheckboxNextState,
  reconcileCheckboxSelection,
  resolveControlAccessibleName,
  resolveInitialRadioValue,
  resolveRadioTabStop,
  resolveInitialTabValue,
  reconcileRadioSelection,
  resolveScrollRevealOffset,
  selectionGroupBehaviorDefaults,
  toggleCheckboxSelection,
  validateCheckboxSelection,
  validateRadioSelection,
  validateSelectionItems,
  type CheckboxGroupSelection,
  type CheckboxState,
  type SelectionItemDescriptor,
  type SelectionOrientation,
} from "@hjmds/design-contracts/behaviors";
import {
  Children,
  Fragment,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  Text as NativeText,
  TextInput,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type SwitchProps as NativeSwitchProps,
  type TextInputProps,
} from "react-native";

import { useScrollerState } from "./internal/scroller-state.js";
import { mixedCheckboxState, useControllableState } from "./internal/state.js";
import { webChoiceProps, webOnly } from "./internal/web-a11y.js";
import {
  logicalTextAlign,
  minimumTargetStyle,
  resolveNativeFontStyle,
  resolveNativeTextScaleProps,
  resolveNativeThumbStyle,
} from "./internal/styles.js";
import { Grid, Text } from "./primitives.js";
import type { GridDescriptor } from "@hjmds/design-contracts/grid";
import { useHjmNativeTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import X from "lucide-react-native/icons/x";
import Check from "lucide-react-native/icons/check";
import Minus from "lucide-react-native/icons/minus";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { settleValue } from "./internal/settle-value.js";

type FieldAccessibleName =
  | Readonly<{
      label: string;
      accessibilityLabel?: string;
    }>
  | Readonly<{
      label?: undefined;
      accessibilityLabel: string;
    }>;

type BaseFieldProps = Omit<
  TextInputProps,
  | "accessibilityLabel"
  | "defaultValue"
  | "multiline"
  | "onChangeText"
  | "style"
  | "value"
> &
  Readonly<{
    value?: string;
    defaultValue?: string;
    /**
     * Upper bound for a growing multiline field, in visible lines. Height is
     * recipe-owned, so this semantic axis replaces `inputStyle={{ maxHeight }}`.
     */
    maxVisibleLines?: number;
    /**
     * Lower bound for a growing multiline field, in visible lines. Height is
     * recipe-owned, so this semantic axis replaces `inputStyle={{ minHeight }}`.
     */
    minVisibleLines?: number;
    /**
     * Text placement inside the control. `start` follows the resolved
     * direction; `center` suits a short, ceremonial single value such as a
     * nickname or a code. Replaces `inputStyle={{ textAlign }}`.
     */
    align?: FieldAlign;
    /**
     * Face for the value the person writes, such as a handwriting font the product loaded. Field chrome (label,
     * helper, counter) keeps the UI face. Omitted or undefined while the face is still loading uses the UI face.
     */
    contentFontFamily?: string;
    onValueChange?: (value: string) => void;
    /** Helper copy below the control; the same name as the Web renderer. */
    description?: string;
    error?: string;
    /** External group errors can mark this field without repeating inline copy. Supply accessibilityHint. */
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
    busy?: boolean;
    variant?: FieldVariant;
    shape?: FieldShape;
    /** Canonical layout-only placement for the complete field. Controlled keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * Page-entry target: true prefers this field, false excludes it, omission uses tree order. Only chooses during
     * entry; revealing a field after interaction does not focus it. Bottom sheets disable automatic input focus.
     */
    initialFocusTarget?: boolean;
  }>;

type AccessibleFieldProps = BaseFieldProps & FieldAccessibleName;

function resolveFieldAccessibleName(
  label: string | undefined,
  accessibilityLabel: string | undefined,
): Readonly<{ accessibleName: string; visibleLabel?: string }> {
  const visibleLabel = label?.trim();
  const explicitAccessibleName = accessibilityLabel?.trim();
  const accessibleName = explicitAccessibleName || visibleLabel;
  if (!accessibleName) {
    throw new TypeError(
      "Field requires a non-empty label or accessibilityLabel",
    );
  }
  return {
    accessibleName,
    ...(visibleLabel ? { visibleLabel } : {}),
  };
}

/** TextField and TextArea only; SearchField and PasswordField have no free-text limit to count. */
type CharacterCountProps = Readonly<{
  /**
   * Shows `length/max` and the product's sentence for the current status under the control
   * (`resolveCharacterCount`). `overflow: "block"` (default) also sets `maxLength`; do not pass both.
   */
  characterCount?: CharacterCountOptions;
}>;

/*
  Character count (characterCountRecipe, 2026-10-23 BurnTok TextLengthHint). The row is hidden from the
  accessibility tree and its sentence and counter are appended to the input hint, so they are read on focus without
  a second swipe stop. Entering near/short/over is announced once; announcing each keystroke would talk over the
  typed text. Both platforms use announceForAccessibility because an Android live region on the row would speak on
  every counter change.
*/
function useCharacterCount(
  options: CharacterCountOptions | undefined,
  value: string,
  ownMaxLength: number | undefined,
): Readonly<{ state?: CharacterCountState; maxLength?: number }> {
  if (options && ownMaxLength !== undefined) {
    throw new TypeError("Pass the limit through characterCount.max instead of maxLength");
  }
  const state = options ? resolveCharacterCount(value, options) : undefined;
  const previous = useRef<CharacterCountStatus | undefined>(undefined);
  const status = state?.status;
  useEffect(() => {
    if (state && shouldAnnounceCharacterCount(previous.current, state)) AccessibilityInfo.announceForAccessibility(state.message ?? "");
    previous.current = status;
    // Only a status change announces; the message inside one status changes with every keystroke.
  }, [status]);
  const maxLength = options ? resolveCharacterCountMaxLength(options) : ownMaxLength;
  return { ...(state ? { state } : {}), ...(maxLength === undefined ? {} : { maxLength }) };
}

function CharacterCountRow({ state }: Readonly<{ state: CharacterCountState }>) {
  const { colors, environment } = useHjmNativeTheme();
  const tone = state.invalid ? "invalid" : "idle";
  const color = colors[characterCountRecipe.colors[tone]];
  return (
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      testID="hjm-field-character-count"
      style={{ flexDirection: "row", alignItems: "flex-start", gap: characterCountRecipe.gap, direction: environment.direction }}>
      {state.message ? <Text variant={characterCountRecipe.textVariant} style={{ color, flex: 1 }}>{state.message}</Text> : null}
      <Text variant={characterCountRecipe.textVariant}
        style={{ color, flexShrink: 0, marginStart: "auto", fontVariant: [characterCountRecipe.numeric], fontWeight: characterCountRecipe.counterFontWeight[tone] }}>
        {state.counter}
      </Text>
    </View>
  );
}

type FieldRendererProps = AccessibleFieldProps & FieldPrivateProps & CharacterCountProps &
  Readonly<{
    multiline: boolean;
    search: boolean;
    /** Internal recipe sizing for PasswordField; never exposed as a product style override. */
    recipeMinHeight?: number;
    recipePaddingHorizontal?: number;
    /** Recipe text must drive both glyph metrics and frame growth at large text sizes. */
    recipeTextVariant?: keyof typeof typography;
    /** Component recipe amount for fieldRecipe.disabledScope (PasswordField); defaults by `search`. */
    disabledOpacity?: number;
    searchSize?: SearchFieldSize;
    leading?: ReactNode;
    leadingAction?: ReactNode; trailing?: ReactNode;
  }>;

const FieldRenderer = forwardRef<ComponentRef<typeof TextInput>, FieldRendererProps>(
  function FieldRenderer(
    {
      label,
      value,
      defaultValue = "",
      onValueChange,
      description,
      error,
      invalid = false,
      accessibilityHint,
      required = false,
      disabled = false,
      busy = false,
      variant = fieldRecipe.defaults.variant,
      shape,
      accessibilityLabel,

      layoutStyle,
      allowFontScaling,
      multiline,
      maxVisibleLines,
      minVisibleLines,
      align = fieldRecipe.defaults.align,
      contentFontFamily,
      search,
      recipeMinHeight,
      recipePaddingHorizontal,
      recipeTextVariant,
      disabledOpacity,
      searchSize = searchFieldRecipe.defaults.size,
      leading,
      trailing,
    leadingAction,
      hjmCompactMultiline = false,
      hjmHeld = false,
      hjmDescriptionAlign = "start",
      hjmLabelAbove = false,
      initialFocusTarget,
      onBlur,
      onChange,
      onFocus,
      onContentSizeChange,
      onSelectionChange,
      characterCount,
      maxLength: ownMaxLength,
      ...props
    },
    ref,
  ) {
    const resolvedDisabledOpacity =
      disabledOpacity ?? (search ? searchFieldRecipe.states.disabledOpacity : fieldRecipe.disabledOpacity);
    const theme = useHjmNativeTheme();
    const { colors, environment, textScaling } = theme;
    const [focused, setFocused] = useState(false);
    const [contentHeight, setContentHeight] = useState(0);
    // The content height the editor's own frame has caught up with (bounded composers).
    const [laidOutHeight, setLaidOutHeight] = useState(0);
    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
    const fieldFrameRef = useRef<ComponentRef<typeof View>>(null);
    const restoreFocusRef = useRef(false);
    const selectionRef = useRef<{ start: number; end: number } | null>(null);
    const attachInput = useCallback((node: ComponentRef<typeof TextInput> | null) => {
      if (node === null) restoreFocusRef.current = inputRef.current?.isFocused?.() ?? false;
      if (inputRef.current) setInputVisibilityFrame(inputRef.current, null);
      inputRef.current = node;
      if (node) setInputVisibilityFrame(node, fieldFrameRef);
    }, []);
    const [currentValue, setCurrentValue] = useControllableState({
      ...(value === undefined ? {} : { value }),
      defaultValue,
      ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    /** The last hold (hjmHeld), while a change made during it can still be reported. */
    const lastHold = useRef<HeldText | null>(null);
    const changedAt = useRef<number | null>(null);
    useLayoutEffect(() => { if (hjmHeld) lastHold.current = { text: currentValue, from: performance.now(), until: null }; }, [hjmHeld]);
    useLayoutEffect(() => {
      const hold = lastHold.current;
      if (hold && hold.until === null && currentValue !== hold.text) hold.until = performance.now();
    }, [currentValue, hjmHeld]);
    /**
     * A key pressed while the field was held can be reported after it was let go and cleared, and it carries the held
     * text with it: taken as the value it would bring a sent message back. It goes, new letter included, as every letter
     * typed while held does. While the value is still the held one (the send failed) typing goes on from it.
     */
    const isLateHeldChange = (next: string) => {
      const hold = lastHold.current, at = changedAt.current;
      if (hold === null) return false;
      if (at !== null && wasMadeOnHeldText(hold, currentValue, next, at)) {
        // The editor refused the clear because of this very change, and is told again only now.
        hold.until = performance.now();
        return true;
      }
      if (hold.until === null || at === null || at > hold.until + HELD_TEXT_APPLY_MS) lastHold.current = null;
      return false;
    };
    // Disabled and read-only fields are never focused on entry (busy plain fields are locked too).
    useInitialFocusTarget(inputRef, initialFocusTarget,
      () => !disabled && !props.readOnly && props.editable !== false && (search || !busy));
    const supportText = description;
    const count = useCharacterCount(characterCount, currentValue, ownMaxLength);
    const countHint = count.state ? [count.state.message, count.state.counter].filter(Boolean).join(", ") : undefined;
    const hint = [error ?? accessibilityHint ?? supportText, countHint].filter(Boolean).join(", ") || undefined;
    // Over the limit (overflow "allow") draws the invalid border like an external group error.
    const invalidState = invalid || count.state?.status === "over";
    const { accessibleName, visibleLabel } = resolveFieldAccessibleName(
      label,
      accessibilityLabel,
    );
    // fieldRecipe.inside: a visible label stands inside the frame. A search and a composer are one line by design.
    const insideLabel = !search && !hjmCompactMultiline && !hjmLabelAbove && visibleLabel ? visibleLabel : undefined;
    const inside = insideLabel !== undefined;
    const resolvedShape =
      shape ??
      (search ? searchFieldRecipe.defaults.shape : fieldRecipe.defaults.shape);
    const searchSizing = searchFieldRecipe.sizes[searchSize];
    const resolvedMaxVisibleLines =
      maxVisibleLines ?? fieldRecipe.multilineMaxVisibleLines;
    const borderWidth = fieldRecipe.borderWidth;
    const placeholderColor = search
      ? resolveColorReference(
          searchFieldRecipe.colors.placeholder,
          theme.palette,
        )
      : colors[fieldRecipe.placeholder.color];
    const textStyle =
      theme.tokens.typography[search ? searchSizing.textVariant : inside ? fieldRecipe.inside.textVariant : recipeTextVariant ?? fieldRecipe.textVariant];
    // Native TextInput scales its text without enlarging a fixed frame (BT-QA-020).
    // Size the one-line frame for the same scale instead of capping accessible text.
    const frameTextScale = textScaling.mode === "controlled"
      ? textScaling.scale
      : allowFontScaling === false
      ? 1
      : Math.min(textScaling.scale, props.maxFontSizeMultiplier && props.maxFontSizeMultiplier > 0 ? props.maxFontSizeMultiplier : Infinity);
    // What the frame takes around the editor. With a label inside, the frame holds the padding and the label line, and the
    // editor is the value's lines alone.
    const editorPadding = inside ? 0 : multiline ? fieldRecipe.paddingVertical : fieldRecipe.singleLinePaddingVertical;
    const frameChrome = borderWidth * 2 + (inside
      ? fieldRecipe.inside.paddingVertical * 2 + theme.tokens.typography[fieldRecipe.inside.label.textVariant].lineHeight * textScaling.scale
      : 0);
    const singleLineMinHeight = Math.ceil(textStyle.lineHeight * frameTextScale + editorPadding * 2 + frameChrome);
    // iOS RCTUITextView updates typingAttributes/placeholder but leaves existing
    // attributed text at its old scale (BT-QA-025). Refresh only the native editor,
    // keeping the field's draft state and restoring focus/selection instead of capping text.
    const editorKey = Platform.OS === "ios" && multiline
      ? `multiline-${frameTextScale}`
      : "field";
    // Deps: only an editorKey remount changes the handle; none re-attached callback refs every render.
    useImperativeHandle(ref, () => inputRef.current as ComponentRef<typeof TextInput>, [editorKey]);
    useLayoutEffect(() => {
      if (restoreFocusRef.current) {
        inputRef.current?.focus?.();
        const selection = props.selection ?? selectionRef.current;
        if (selection) inputRef.current?.setNativeProps?.({ selection });
        restoreFocusRef.current = false;
      }
    }, [editorKey, props.selection]);
    // A composer that should open several lines tall asks in lines, not pixels,
    // so the recipe keeps ownership of line height and vertical padding. Compact: see field-private.ts.
    const minHeight = multiline
      ? minVisibleLines === undefined
        ? fieldRecipe.multilineMinHeight
        : Math.max(
            hjmCompactMultiline ? fieldRecipe.minHeight : fieldRecipe.multilineMinHeight,
            textStyle.lineHeight * minVisibleLines +
              (inside ? frameChrome : editorPadding * 2),
          )
      : Math.max(search ? searchSizing.minHeight : recipeMinHeight ?? fieldRecipe.minHeight, inside ? fieldRecipe.inside.minHeight : 0, singleLineMinHeight);
    const editorMinHeight = minHeight - frameChrome;
    const frame = useFieldControlFrame({
      focused: focused && !disabled,
      invalid: Boolean(error) || invalidState,
      minHeight,
      radius: search ? searchFieldRecipe.shapes[resolvedShape] : fieldRecipe.shapes[resolvedShape],
      background: colors[fieldRecipe.variants[variant].background],
      paddingHorizontal: search ? searchSizing.paddingHorizontal : recipePaddingHorizontal ?? fieldRecipe.paddingHorizontal,
      inside,
    });
    const inputTextScaleProps = resolveNativeTextScaleProps(
      textScaling,
      [
        {
          color: search
            ? resolveColorReference(
                searchFieldRecipe.colors.content,
                theme.palette,
              )
            : colors.text,
          // In the label's column a zero basis would be the height; the editor is as wide as the column by itself.
          ...(inside && !(multiline && minVisibleLines !== undefined) ? { flexGrow: 1 } : { flex: 1 }),
          ...(contentFontFamily ? { fontFamily: contentFontFamily } : resolveNativeFontStyle(theme.tokens.fontFamily.ui)),
          fontSize: textStyle.fontSize,
          // A product face ships one weight; a synthesized bold would distort the handwriting.
          ...(contentFontFamily ? {} : { fontWeight: textStyle.fontWeight }),
          ...(multiline ? { lineHeight: textStyle.lineHeight } : singleLineEditorLineHeight(textStyle.lineHeight)),
          minHeight: editorMinHeight,
          // Explicit line bounds opt into content-driven composer sizing, without changing ordinary editors.
          // The frame's border comes out of the content's height as it does out of the minimum: left in, the first letter
          // typed made a one-line composer 2pt taller than the empty one (2026-12-31 오늘야구 chat).
          ...(multiline && minVisibleLines !== undefined ? { height: Math.max(editorMinHeight, Math.min(currentValue ? contentHeight : 0, textStyle.lineHeight * (resolvedMaxVisibleLines ?? 1000) + editorPadding * 2) - (inside ? 0 : borderWidth * 2)) } : {}),
          ...(multiline &&
          resolvedMaxVisibleLines !== null &&
          resolvedMaxVisibleLines !== undefined
            ? {
                maxHeight:
                  textStyle.lineHeight * resolvedMaxVisibleLines +
                  editorPadding * 2,
              }
            : {}),
          paddingHorizontal: 0,
          paddingVertical: editorPadding,
          textAlign:
            align === "center"
              ? "center"
              : logicalTextAlign(environment.direction),
          textAlignVertical: multiline ? "top" : "center",
          ...webEditorReset,
        },
      ],
      allowFontScaling,
    );

    // SearchField `busy` means "results are loading", not "this value is being committed":
    // locking the editor dropped every keystroke typed while suggestions refreshed, while the
    // Web SearchField keeps typing under `aria-busy` (2026-10-06 parity follow-up). Plain
    // fields keep the lock because their busy means a pending save of the current value.
    // iOS scrolls the one-line viewport before reporting intrinsic growth. Keep bounded
    // composers unscrollable until their content exceeds the recipe cap; ordinary editors retain caller behavior.
    const editor = (<TextInput
            key={editorKey}
            // iOS draws a light keyboard under a dark theme unless told; the theme owns the field, so it owns the
            // keyboard appearance too (2026-12-07 Utilverse dark zone review). A caller value still wins.
            keyboardAppearance={environment.theme}
            {...fieldCaretProps(colors)}
            {...keyboardDoneProps(theme.keyboardDoneLabel)}
            // As in Text: iOS otherwise breaks Korean inside words, most visibly in a narrow field (2027-01-02 Spint QA).
            lineBreakStrategyIOS="hangul-word"
            {...props}
            {...(count.maxLength === undefined ? {} : { maxLength: count.maxLength })}
            {...inputTextScaleProps}
            ref={attachInput}
            accessibilityHint={hint}
            accessibilityLabel={accessibleName}
            accessibilityRole={search ? "search" : undefined}
            accessibilityState={{ busy: busy || hjmHeld, disabled }}
            editable={!disabled && !props.readOnly && props.editable !== false && (search || !busy)}
            multiline={multiline}
            // An unscrollable UITextView draws only the lines that fitted its previous height: each line the field grew for
            // stayed blank until it grew again (2026-12-31 Yajalal chat). Turning scrolling on once the editor has the new
            // frame lays every line out, and with nothing left over there is nothing to scroll.
            {...(multiline && minVisibleLines !== undefined ? { onLayout: () => setLaidOutHeight(contentHeight) } : {})}
            scrollEnabled={multiline && minVisibleLines !== undefined
              ? !!currentValue && Platform.OS === "ios" && contentHeight > (inside ? editorMinHeight : minHeight) && laidOutHeight === contentHeight || !!currentValue && contentHeight > textStyle.lineHeight * (resolvedMaxVisibleLines ?? 1000) + editorPadding * 2
              : props.scrollEnabled}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onContentSizeChange={event => {
              // Bounded sizing is owned by the unconstrained text measurement below.
              onContentSizeChange?.(event);
            }}
            onSelectionChange={event => {
              selectionRef.current = event.nativeEvent.selection;
              onSelectionChange?.(event);
            }}
            onChange={(event) => {
              // TextInput calls this before onChangeText, which has no event of its own.
              changedAt.current = event.timeStamp;
              onChange?.(event);
            }}
            onChangeText={(next) => {
              // Not passing it on is enough: TextInput sets the native text back to `value` when they differ.
              // It does so only now, so a value cleared before the hold ended is on its way again from here.
              if (hjmHeld && lastHold.current?.until != null) lastHold.current.until = performance.now();
              if (!hjmHeld && !disabled && !props.readOnly && props.editable !== false && (search || !busy) && !isLateHeldChange(next)) setCurrentValue(next);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            placeholderTextColor={placeholderColor}
            value={currentValue}
          />
    );

    const entry = multiline && minVisibleLines !== undefined ? <View style={{ ...(inside ? { flexGrow: 1 } : { flex: 1 }), flexDirection: "row" }}>
            {/* iOS reports the constrained editor viewport as content height. Measure the same
                text at its actual width without height constraints; this also preserves trailing newlines. */}
            {/* Same face and line breaking as the editor: another one breaks lines elsewhere and the height is wrong. */}
            <NativeText lineBreakStrategyIOS="hangul-word" {...resolveNativeTextScaleProps(textScaling, [{
              ...(contentFontFamily ? { fontFamily: contentFontFamily } : { ...resolveNativeFontStyle(theme.tokens.fontFamily.ui), fontWeight: textStyle.fontWeight }), fontSize: textStyle.fontSize,
              lineHeight: textStyle.lineHeight,
              position: "absolute", left: 0, right: 0, opacity: 0,
              paddingVertical: editorPadding,
            }], allowFontScaling)} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              pointerEvents="none" onTextLayout={event => setContentHeight(
                event.nativeEvent.lines.reduce((height, line) => height + Math.max(line.height, textStyle.lineHeight), 0) + editorPadding * 2
              )}>{currentValue + "\u200b"}</NativeText>
            {editor}
          </View> : editor;
    return (
      <NativeFieldFrame
        frameRef={fieldFrameRef}
        descriptionAlign={hjmDescriptionAlign}
        {...(visibleLabel === undefined || inside ? {} : { label: visibleLabel })}
        required={required}
        {...(error === undefined ? {} : { error })}
        {...(supportText === undefined ? {} : { description: supportText })}
        // fieldRecipe.disabledScope (2026-10-06): label and control fade, the hint and the
        // error do not. This frame used to carry the opacity, which faded the support text
        // that explains the locked state; Web made the same change in the same release.
        {...(disabled ? { disabledOpacity: resolvedDisabledOpacity } : {})}
        style={layoutStyle}
      >
        <View
          {...fieldFramePress(inside && !disabled, inputRef)}
          style={{
            ...frame.style,
            opacity: disabled ? resolvedDisabledOpacity : 1,
            alignItems: multiline ? "stretch" : "center",
            gap: search ? searchSizing.gap : 0,
          }}
        >
          {leading ? (
            <View
              accessibilityElementsHidden
              accessible={false}
              importantForAccessibility="no-hide-descendants"
            >
              {leading}
            </View>
          ) : null}
          {leadingAction ? <View style={{ alignSelf: "center", marginVertical: frame.affixMargin }}>{leadingAction}</View> : null}
          {insideLabel === undefined ? entry : <FieldInsideColumn label={insideLabel} color={frame.labelColor} required={required}>{entry}</FieldInsideColumn>}
          {trailing}
          {frame.ring}
        </View>
        {count.state ? <CharacterCountRow state={count.state} /> : null}
      </NativeFieldFrame>
    );
  },
);

export type TextFieldProps = AccessibleFieldProps & CharacterCountProps;

export const TextField: ReturnType<typeof forwardRef<ComponentRef<typeof TextInput>, TextFieldProps>> = forwardRef<ComponentRef<typeof TextInput>, TextFieldProps>(function TextField(props, ref) {
  return <FieldRenderer {...props} ref={ref} multiline={false} search={false} />;
});

export type TextAreaProps = AccessibleFieldProps & CharacterCountProps & Readonly<{ trailing?: ReactNode; leadingAction?: ReactNode }>;

export const TextArea: ReturnType<typeof forwardRef<ComponentRef<typeof TextInput>, TextAreaProps>> = forwardRef<ComponentRef<typeof TextInput>, TextAreaProps>(function TextArea(props, ref) {
  return <FieldRenderer {...props} ref={ref} multiline search={false} />;
});

export type SearchFieldAffordanceRenderProps = Readonly<{
  color: string;
  size: number;
  disabled: boolean;
}>;

export type SearchFieldProps = AccessibleFieldProps &
  Readonly<{
    size?: SearchFieldSize;
    /** Localized accessible name for the clear action. */
    clearLabel: string;
    /** Localized accessible name announced while search is busy. */
    busyLabel: string;
    onClear?: () => void;
    /** Decorative leading content. Defaults to a neutral search glyph. */
    leading?: ReactNode;
    /** Product-owned trailing content shown only when clear/busy is absent. */
    trailing?: ReactNode;
    renderLeading?: (props: SearchFieldAffordanceRenderProps) => ReactNode;
    renderClearIcon?: (props: SearchFieldAffordanceRenderProps) => ReactNode;
    renderBusyIndicator?: (props: SearchFieldAffordanceRenderProps) => ReactNode;
  }>;

export const SearchField: ReturnType<typeof forwardRef<ComponentRef<typeof TextInput>, SearchFieldProps>> = forwardRef<ComponentRef<typeof TextInput>, SearchFieldProps>(function SearchField(
  {
    clearLabel,
    busyLabel,
    onClear,
    leading: leadingNode,
    trailing: trailingNode,
    renderLeading,
    renderClearIcon,
    renderBusyIndicator,
    value,
    defaultValue,
    onValueChange,
    size = searchFieldRecipe.defaults.size,
    busy = false,
    disabled = false,
    ...props
  },
  ref,
) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // Single-line child editor never remounts.
  useImperativeHandle(ref, () => inputRef.current as ComponentRef<typeof TextInput>, []);
  const theme = useHjmNativeTheme();
  const searchSizing = searchFieldRecipe.sizes[size];
  const iconProps: SearchFieldAffordanceRenderProps = {
    color: resolveColorReference(searchFieldRecipe.colors.leading, theme.palette),
    size: glyph[searchSizing.glyph],
    disabled,
  };
  const [searchValue, setSearchValue] = useControllableState({
    ...(value === undefined ? {} : { value }),
    defaultValue: defaultValue ?? "",
    ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
  });
  const leading = leadingNode ?? renderLeading?.(iconProps);
  const trailing = busy ? (
    <View
      accessibilityLabel={busyLabel}
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      style={{
        alignItems: "center",
        height: searchSizing.clearDiameter,
        justifyContent: "center",
        marginEnd: -fieldActionOverhang(searchSizing.clearDiameter, iconProps.size),
        width: searchSizing.clearDiameter,
      }}
    >
      {renderBusyIndicator?.(iconProps) ?? (
        <ActivityIndicator color={iconProps.color} size={iconProps.size} />
      )}
    </View>
  ) : searchValue.length > 0 && !props.readOnly && props.editable !== false ? (
    <Pressable
      accessibilityLabel={clearLabel}
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={searchSizing.clearHitSlop}
      onPress={() => {
        setSearchValue("");
        onClear?.();
        inputRef.current?.focus();
      }}
      style={{
        alignItems: "center",
        height: searchSizing.clearDiameter,
        justifyContent: "center",
        marginEnd: -fieldActionOverhang(searchSizing.clearDiameter, iconProps.size),
        width: searchSizing.clearDiameter,
      }}
    >
      {renderClearIcon?.(iconProps) ?? (
        <LucideGlyph icon={X} size={iconProps.size} color={theme.colors.textMuted} />
      )}
    </Pressable>
  ) : trailingNode;
  return (
    <FieldRenderer
      {...props}
      ref={inputRef}
      busy={busy}
      disabled={disabled}
      leading={leading}
      multiline={false}
      onValueChange={(next) => {
        // Typing continues while busy (same as Web `loading`); only disabled ignores input.
        if (!disabled) setSearchValue(next);
      }}
      search
      searchSize={size}
      trailing={trailing}
      value={searchValue}
    />
  );
});

export type PasswordFieldToggleRenderProps = Readonly<{
  name: "visibility" | "visibilityOff";
  color: string;
  size: number;
  revealed: boolean;
  disabled: boolean;
}>;

export type PasswordFieldProps = Omit<
  BaseFieldProps,
  | "autoComplete"
  | "defaultValue"
  | "secureTextEntry"
  | "textContentType"
  | "value"
> & FieldAccessibleName &
  Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    revealed?: boolean;
    defaultRevealed?: boolean;
    onRevealedChange?: (revealed: boolean) => void;
    autofillHint: PasswordFieldAutofillHint;
    revealLabel: string;
    concealLabel: string;
    size?: PasswordFieldSize;
    renderToggleIcon?: (props: PasswordFieldToggleRenderProps) => ReactNode;
  }>;

// The recipe names the mark for each state (visibility / visibilityOff); they are Lucide Eye / EyeOff, the glyphs the
// contract maps those semantic names to.
function DefaultPasswordToggleIcon({ name, color, size }: Pick<PasswordFieldToggleRenderProps, "name" | "color" | "size">) {
  return <LucideGlyph icon={name === "visibilityOff" ? EyeOff : Eye} size={size} color={color} />;
}

/** Password input with independent reveal state and native autofill translation. */
export const PasswordField: ReturnType<typeof forwardRef<ComponentRef<typeof TextInput>, PasswordFieldProps>> = forwardRef<ComponentRef<typeof TextInput>, PasswordFieldProps>(function PasswordField(
  {
    revealed: revealedProp,
    defaultRevealed = false,
    onRevealedChange,
    autofillHint,
    revealLabel,
    concealLabel,
    size = passwordFieldRecipe.defaults.size,
    renderToggleIcon,
    disabled = false,
    onSelectionChange,
    ...props
  },
  forwardedRef,
) {
  const theme = useHjmNativeTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // Single-line child editor never remounts.
  useImperativeHandle(forwardedRef, () => inputRef.current as ComponentRef<typeof TextInput>, []);
  const selectionRef = useRef({ start: 0, end: 0 });
  const [revealed, setRevealed] = useControllableState({
    ...(revealedProp === undefined ? {} : { value: revealedProp }),
    defaultValue: defaultRevealed,
    ...(onRevealedChange === undefined ? {} : { onChange: onRevealedChange }),
  });
  const resolved = resolvePasswordFieldDescriptor(
    { revealed, autofillHint },
    {
      composeToggleAccessibleName: ({ willReveal }) =>
        willReveal ? revealLabel : concealLabel,
    },
  );
  // Size is a minimum; both text and frame derive from themed metrics so large text cannot be clipped.
  const metrics = passwordFieldRecipe.sizes[size];
  const toggleColor = resolveColorReference(passwordFieldRecipe.toggle.color, theme.palette);
  const appearance: PasswordFieldToggleRenderProps = {
    name: revealed
      ? passwordFieldRecipe.toggle.icons.revealed
      : passwordFieldRecipe.toggle.icons.concealed,
    color: toggleColor,
    size: glyph.sm,
    revealed,
    disabled,
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      inputRef.current?.setNativeProps({ selection: selectionRef.current });
    }, 0);
    return () => clearTimeout(timeout);
  }, [revealed]);

  return (
    <FieldRenderer
      // iOS picks a Latin keyboard only while the entry is secure, so revealing switched to the last used one and Hangul
      // went into the password (2026-12-23). The same type in both states also keeps the keyboard from changing on toggle.
      // Android's counterpart, `visible-password`, stays out: React Native merges it and `secureTextEntry` into one flag
      // set in an unspecified order, and one order leaves an input type of 0, a field without a soft keyboard.
      {...(Platform.OS === "ios" ? { keyboardType: "ascii-capable" as const } : {})}
      {...props}
      ref={inputRef}
      autoComplete={autofillHint === "none" ? "off" : autofillHint === "current" ? "current-password" : "new-password"}
      disabled={disabled}
      // passwordFieldRecipe.states owns the amount; both renderers used the field default 0.6 until 2026-10-06.
      disabledOpacity={passwordFieldRecipe.states.disabledOpacity}
      recipeTextVariant={size === "large" ? "bodyLarge" : fieldRecipe.textVariant}
      recipeMinHeight={metrics.minHeight}
      recipePaddingHorizontal={metrics.paddingHorizontal}
      multiline={false}
      onSelectionChange={(event) => {
        selectionRef.current = event.nativeEvent.selection;
        onSelectionChange?.(event);
      }}
      search={false}
      secureTextEntry={resolved.nativeSecureTextEntry}
      importantForAutofill={autofillHint === "none" ? "no" : props.importantForAutofill}
      textContentType={autofillHint === "none" ? "none" : autofillHint === "current" ? "password" : "newPassword"}
      trailing={(
        <Pressable
          accessibilityLabel={resolved.toggleAccessibleName}
          accessibilityRole="button"
          // No `selected`: the label already names the next action, and VoiceOver
          // would read "Selected, Hide password" — the Native twin of the
          // `aria-pressed` the contract rules out (password-field.md, rationale 1).
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => setRevealed(!revealed)}
          style={({ pressed }) => ({
            alignItems: "center",
            height: metrics.toggleDiameter,
            justifyContent: "center",
            marginEnd: -fieldActionOverhang(metrics.toggleDiameter, appearance.size),
            // The 44 target lies over the frame's border, and its padding when the label is inside; beside them the frame
            // drew 46 (2026-12-24).
            marginVertical: -(fieldRecipe.borderWidth + (props.label?.trim() ? fieldRecipe.inside.paddingVertical : 0)),
            opacity: pressed ? opacityToken.pressed : 1,
            width: metrics.toggleDiameter,
          })}
        >
          {renderToggleIcon?.(appearance) ?? <DefaultPasswordToggleIcon {...appearance} />}
        </Pressable>
      )}
    />
  );
});

export type OtpFieldProps = Omit<
  BaseFieldProps,
  | "autoComplete"
  | "defaultValue"
  | "inputStyle"
  | "keyboardType"
  | "multiline"
  | "onChangeText"
  | "secureTextEntry"
  | "textContentType"
  | "value"
> & FieldAccessibleName &
  Readonly<{
    length: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onComplete?: (value: string) => void;
    size?: OtpFieldSize;
    presentation?: OtpFieldPresentation;

  }>;

/** One accessible numeric TextInput rendered through decorative OTP slots. */
export const OtpField: ReturnType<typeof forwardRef<ComponentRef<typeof TextInput>, OtpFieldProps>> = forwardRef<ComponentRef<typeof TextInput>, OtpFieldProps>(function OtpField(
  {
    label,
    accessibilityLabel,
    description,
    error,
    required = false,
    disabled = false,
    busy = false,
    readOnly = false,
    length,
    value: valueProp,
    defaultValue = "",
    onValueChange,
    onComplete,
    size = otpFieldRecipe.defaults.size,
    presentation = "boxes",
    // Inherited from BaseFieldProps; before 1.13 it fell into `...props` and was spread onto the
    // hidden TextInput, so OtpField silently ignored its own canonical placement prop.
    layoutStyle,

    allowFontScaling,
    onBlur,
    onFocus,
    ...props
  },
  ref,
) {
  assertNoRemovedStyleProps("OtpField", props, ["slotStyle", "slotTextStyle"]);
  const supportText = description;
  const theme = useHjmNativeTheme();

  const { accessibleName, visibleLabel } = resolveFieldAccessibleName(label, accessibilityLabel);
  const [focused, setFocused] = useState(false);
  const [value, setValue] = useControllableState({
    ...(valueProp === undefined ? {} : { value: valueProp }),
    defaultValue: resolveOtpFieldValue(length, defaultValue),
    ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
  });
  const slots = getOtpFieldSlotValues({ length, value });
  const complete = value.length === length;
  const wasCompleteRef = useRef(complete);
  useEffect(() => {
    if (complete && !wasCompleteRef.current) onComplete?.(value);
    wasCompleteRef.current = complete;
  }, [complete, onComplete, value]);
  const metrics = otpFieldRecipe.sizes[size];
  const activeIndex = Math.min(value.length, length - 1);
  const slotHeight = Math.max(
    metrics.slotHeight,
    theme.tokens.typography[metrics.textVariant].lineHeight * theme.environment.textScale + spacing.xs * 2,
  );
  const baseBorder = resolveColorReference(otpFieldRecipe.slot.border, theme.palette);
  const focusBorder = resolveColorReference(otpFieldRecipe.slot.focusBorder, theme.palette);
  const invalidBorder = resolveColorReference(otpFieldRecipe.slot.invalidBorder, theme.palette);
  const filledBorder = resolveColorReference(otpFieldRecipe.slot.filledBorder, theme.palette);
  const slotBackground = resolveColorReference(otpFieldRecipe.slot.background, theme.palette);
  const contentColor = resolveColorReference(otpFieldRecipe.slot.content, theme.palette);
  // fieldRecipe.disabledScope: label and slots fade; the hint/error below keep full contrast.
  // The whole column used to fade (2026-10-06 change, same as Web).
  const disabledOpacity = disabled || busy ? otpFieldRecipe.states.disabledOpacity : 1;

  return (
    <View
      style={[
        { gap: fieldRecipe.label.gap },
        layoutStyle,
      ]}
    >
      {visibleLabel ? (
        <Text
          style={{
            color: theme.colors[fieldRecipe.label.color],
            fontWeight: fieldRecipe.label.fontWeight,
            opacity: disabledOpacity,
          }}
          tone="body"
          variant={fieldRecipe.label.textVariant}
        >
          {visibleLabel}{required ? " *" : ""}
        </Text>
      ) : null}
      <View style={{ gap: otpFieldRecipe.support.gap }}>
        <View
          style={{
            direction: "ltr",
            maxWidth: metrics.slotSize * length + metrics.gap * (length - 1),
            opacity: disabledOpacity,
            position: "relative",
            width: "100%",
          }}
        >
          <TextInput
            keyboardAppearance={theme.environment.theme}
            {...keyboardDoneProps(theme.keyboardDoneLabel)}
            {...props}
            ref={ref}
            accessibilityHint={error ?? supportText}
            accessibilityLabel={accessibleName}
            accessibilityState={{ busy, disabled: disabled || readOnly }}
            allowFontScaling={allowFontScaling}
            autoComplete="one-time-code"
            caretHidden
            editable={!disabled && !busy && !readOnly && props.editable !== false}
            keyboardType="number-pad"
            maxLength={length}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onChangeText={(rawText) => setValue(resolveOtpFieldValue(length, rawText))}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            selectionColor="transparent"
            style={{
              bottom: 0,
              color: "transparent",
              left: 0,
              // UIKit excludes views with opacity <= 0.01 from hit testing.
              // Keep it behind the pointer-transparent slots: Android may paint
              // composing text despite a transparent text color. At 1pt all of it stays behind the first slot, so the
              // gaps between slots need no fill (a full-width strip showed as a dark band on elevated surfaces).
              fontSize: 1,
              padding: 0,
              position: "absolute",
              right: 0,
              top: 0,
              zIndex: 0,
            }}
            textContentType="oneTimeCode"
            value={value}
          />
          <View
            pointerEvents="none"
            style={{ flexDirection: "row", gap: metrics.gap, width: "100%", zIndex: 1 }}
          >
          {slots.map((digit, index) => {
            const borderColor = error
              ? invalidBorder
              : focused && index === activeIndex
                ? focusBorder
                : digit
                  ? filledBorder
                  : baseBorder;
            const active = focused && index === activeIndex;
            const slotState = resolveFieldFrameState({ focused: active, invalid: Boolean(error) });
            return (
              <View
                accessibilityElementsHidden
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                key={index}
                style={[
                  {
                    alignItems: "center",
                    // An underline has no frame, so a fill would show as a box on a sheet or card (as Web).
                    backgroundColor: presentation === "underline" ? "transparent" : slotBackground,
                    borderColor,
                    borderRadius: presentation === "underline" ? 0 : theme.tokens.radius[otpFieldRecipe.slot.radius],
                    // Underline changes only decoration; one TextInput still owns edits and autofill.
                    borderWidth: presentation === "underline" ? 0 : otpFieldRecipe.slot.borderWidth,
                    borderBottomWidth: presentation === "underline" ? 2 : otpFieldRecipe.slot.borderWidth,
                    flex: 1,
                    height: slotHeight,
                    justifyContent: "center",
                    maxWidth: metrics.slotSize,
                    minWidth: 0,
                    zIndex: 1,
                  },
                ]}
              >
                <Text
                  accessible={false}
                  align="center"
                  allowFontScaling={allowFontScaling}
                  style={[{ color: contentColor }]}
                  variant={metrics.textVariant}
                >
                  {digit}
                </Text>
                {presentation !== "underline"
                  ? <FieldStateRing color={borderColor} state={slotState} restWidth={otpFieldRecipe.slot.borderWidth}
                      radius={theme.tokens.radius[otpFieldRecipe.slot.radius]} offset={-otpFieldRecipe.slot.borderWidth} />
                  // The active line doubles below the slot, as Web, so focus is not a hue change alone.
                  : active ? <View style={{ backgroundColor: borderColor, bottom: -4, height: 2, left: 0, position: "absolute", right: 0 }} /> : null}
              </View>
            );
          })}
          </View>
        </View>
        <FieldMessage
          {...(error === undefined ? {} : { error })}
          {...(supportText === undefined ? {} : { supportText })}
        />
      </View>
    </View>
  );
});

export type ChoiceVisualRenderProps = Readonly<{
  checked: CheckboxState;
  selected: boolean;
  disabled: boolean;
  readOnly: boolean;
  color: string;
  size: number;
}>;

type ChoiceVisualProps = Readonly<{
  presentation?: SelectionControlPresentation;
  size?: SelectionControlSize;
  indicator?: "default" | "none";
  /** Canonical layout-only placement for the row (or the group frame). Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;




}>;

type ChoiceRowProps = ChoiceVisualProps & Readonly<{
  /**
   * The row sits in a group `grid` cell. A chip then fills its column with the label centred: hugging its label left
   * each chip at the start of a wider cell, so three columns read as a ragged scatter (2026-12-09 Utilverse 단위 변환).
   */
  fillCell?: boolean;
  /** The row sits beside others on a wrapping line, so its width is its content's. */
  inFlow?: boolean;
  selectionTone?: "neutral" | "brand" | "brand-outline";
  kind: "checkbox" | "radio";
  label: string;
  labelContent?: ReactNode;
  action?: Readonly<{ label: string; accessibilityLabel?: string; onAction: () => void; disabled?: boolean }>;
  description?: string | undefined;
  checked: CheckboxState;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
  readOnlyLabel?: string | undefined;
  requiredLabel?: string | undefined;
  invalidLabel?: string | undefined;
  accessibilityHint?: string | undefined;
  leading?: ReactNode | undefined;
  renderLeading?: ((props: ChoiceVisualRenderProps) => ReactNode) | undefined;
  renderIndicator?: ((props: ChoiceVisualRenderProps) => ReactNode) | undefined;
  onActivate: () => void;
  /** Roving tabindex position inside a radio group. Web renderer only. */
  webTabIndex?: number | undefined;
  /** Chip rail (CheckboxGroup overflow="scroll") measures each chip and reveals the focused one. */
  onRailLayout?: ((event: LayoutChangeEvent) => void) | undefined;
  onRailFocus?: (() => void) | undefined;
}>;

// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
function ChoiceRow({
  selectionTone = "neutral",
  kind,
  label,
  labelContent,
  action,
  description,
  checked,
  disabled,
  readOnly,
  required,
  invalid,
  readOnlyLabel,
  requiredLabel,
  invalidLabel,
  accessibilityHint,
  presentation = selectionControlRecipe.defaults.presentation,
  size = selectionControlRecipe.defaults.size,
  indicator = "default",
  leading,
  renderLeading,
  renderIndicator,
  onActivate: suppliedActivate,
  webTabIndex,
  layoutStyle,
  onRailLayout,
  onRailFocus,
  fillCell = false,
  inFlow = false,
}: ChoiceRowProps) {
  const theme = useHjmNativeTheme();
  const haptics = useHaptics();
  const onActivate = () => { if (kind === "checkbox") haptics("selection"); suppliedActivate(); };
  const metrics = selectionControlRecipe.sizes[size];
  const chips = presentation === "chips", chipMetrics = chipRecipe.sizes[size];
  const hugsLabel = chips && !fillCell;
  const railWidth = useContext(RailChipWidthContext);
  const railChip = hugsLabel && railWidth !== null;
  const rowMinHeight = chips ? visibleControlHeight(chipMetrics.height, theme.environment.minimumVisualTarget) : metrics.rowMinHeight;
  const plate = selectionControlRecipe.presentations[presentation];
  const selected = checked === true || checked === "mixed";
  const chipState = chipRecipe.states[selected ? "selected" : "idle"];
  const outlineSelected = selected && selectionTone === "brand-outline";
  // A chosen chip is the solid plate in every tone but `brand-outline` (chipRecipe.states.selected).
  const brandSelected = selected && !outlineSelected && (chips || selectionTone === "brand");
  const selectedContent = brandSelected ? resolveColorReference(selectionControlRecipe.states.selectedBrand.content, theme.palette) : undefined;
  const brandGlyph = useMemo(() => selectedContent === undefined ? null : { color: selectedContent, size: glyph.md }, [selectedContent]);
  const indicatorColor = chips && outlineSelected ? theme.colors.contentBrand : resolveColorReference(
    chips ? chipState.content : selectionControlRecipe.states.indicator,
    theme.palette,
  );
  const appearance: ChoiceVisualRenderProps = {
    checked,
    selected,
    disabled,
    readOnly,
    color: selectedContent ?? indicatorColor,
    size: metrics.control,
  };
  const resolvedLeading = leading ?? renderLeading?.(appearance);
  // `plain` and `grouped` rows have no plate of their own (background null), as on Web: until 2026-12-07 Native painted
  // them the canvas, which showed as grey bars inside a grouped card on a surface host.
  // A selected `grouped`/`plain` row keeps its surface (`selectedFill`): its mark already shows the choice.
  const plateBackground = outlineSelected ? selectionControlRecipe.states.idleBackground : brandSelected ? selectionControlRecipe.states.selectedBrand.background : chips ? chipState.background : selected && plate.selectedFill
    ? selectionControlRecipe.states.selectedBackground
    : plate.background;
  const plateBorder = invalid
    ? selectionControlRecipe.states.invalidBorder
    : brandSelected || outlineSelected ? selectionControlRecipe.states.selectedBrand.background : chips ? chipState.border : selected
      ? selectionControlRecipe.states.selectedBorder
      : plate.border;
  const frameStyle = {
    ...(chips ? { maxWidth: railChip ? railWidth : "100%" as const } : {}),
    backgroundColor: plateBackground === null ? "transparent" : resolveColorReference(plateBackground, theme.palette),
    borderColor: plateBorder ? resolveColorReference(plateBorder, theme.palette) : "transparent",
    borderRadius: theme.tokens.radius[plate.radius],
    borderWidth: plate.borderWidth,
  };
  const resolvedHint = [
    accessibilityHint ?? description,
    required ? requiredLabel : undefined,
    readOnly ? readOnlyLabel : undefined,
    invalid ? invalidLabel : undefined,
  ].filter(Boolean).join(". ") || undefined;
  const target = (
    <PressableSurface
      // A row keeps its size (its neighbours share an edge) and a target beside an action shares one plate with it.
      press={action ? "none" : chips ? "control" : presentation === "card" ? "surface" : "none"}
      scrollAware={!chips}
      {...(action ? {} : { layoutStyle })}
      accessibilityHint={resolvedHint}
      accessibilityLabel={label}
      accessibilityRole={kind}
      // See mixedCheckboxState: a checkbox leaving "mixed" kept the suffix on Android.
      accessibilityState={kind === "checkbox" ? mixedCheckboxState(checked, { disabled: disabled || readOnly }) : { checked, disabled: disabled || readOnly }}
      {...webOnly(webChoiceProps({
        kind,
        checked,
        disabled,
        readOnly,
        onActivate,
        ...(webTabIndex === undefined ? {} : { tabIndex: webTabIndex }),
      }))}
      disabled={disabled || readOnly}
      hitSlop={chips ? chipMetrics.hitSlop : plate.useSizePadding ? 0 : metrics.hitSlop}
      {...(onRailFocus ? { onFocus: onRailFocus } : {})}
      {...(onRailLayout && !action ? { onLayout: onRailLayout } : {})}
      onPress={() => {
        if (!readOnly) onActivate();
      }}
      style={({ pressed }) => [
        {
          alignItems: "center",
          alignSelf: hugsLabel ? "flex-start" : "stretch",
          ...(chips && fillCell ? { justifyContent: "center" } as const : {}),
          // Grid cells stretch to the tallest sibling; the visible card must fill that cell too.
          flexGrow: presentation === "card" ? 1 : undefined,
          ...frameStyle,
          direction: theme.environment.direction,
          flexDirection: "row",
          gap: chips ? chipMetrics.gap : metrics.gap,
          minHeight: rowMinHeight,
          opacity: disabled
            ? selectionControlRecipe.states.disabledOpacity
            : pressed && !readOnly
              ? opacityToken.pressed
              : 1,
          paddingHorizontal: chips ? chipMetrics.paddingHorizontal : plate.useSizePadding ? metrics.paddingHorizontal : 0,
          paddingVertical: chips ? chipMetrics.paddingVertical : plate.useSizePadding ? metrics.paddingVertical : 0,
        },
        action ? { ...(inFlow ? { flexShrink: 1 } : { flex: 1 }), minWidth: 0, backgroundColor: "transparent", borderWidth: 0, borderRadius: 0, opacity: pressed && !readOnly && !disabled ? opacityToken.pressed : 1 } : null,
      ]}
    >
      {chips && indicator === "default" && renderIndicator ? (
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{renderIndicator(appearance)}</View>
      ) : chips && indicator === "default" && selected ? (
        // The same mark as a selected Chip, so one choice looks the same in either component (2026-12-23).
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <LucideGlyph icon={checked === "mixed" ? Minus : Check} size={glyph[chipRecipe.selectionIndicator.glyph]}
            color={selectedContent ?? indicatorColor} />
        </View>
      ) : !chips && indicator === "default" ? (
        <SelectionMark kind={kind} checked={checked} size={size} invalid={invalid ?? false} onBrand={brandSelected}>
          {renderIndicator?.(appearance)}
        </SelectionMark>
      ) : null}
      {resolvedLeading ? (
        // Only the brand fill recolours a bare glyph: on every other plate the glyph's own colour already reads.
        <GlyphAppearanceContext.Provider value={brandGlyph}><IconInkContext.Provider value={brandGlyph?.color ?? null}>
        <View
          accessibilityElementsHidden
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          {resolvedLeading}
        </View>
        </IconInkContext.Provider></GlyphAppearanceContext.Provider>
      ) : null}
      {/* Keep an intrinsic basis: basis 0 collapsed horizontal labels (2026-10-17 review).
          Chip copy must also stop growing, or it expands each content-sized chip to the entire group width. So must copy
          on a wrapping line: Yoga sized the group while each label filled a line of its own, and left that height empty
          under the options (2026-12-23 event attendance). */}
      <InheritedTextColorContext.Provider value={selectedContent}>
      <View style={[{ flexGrow: chips || inFlow ? 0 : 1, flexShrink: 1, gap: spacing.xxs, minWidth: 0 }]}>
        {labelContent != null && typeof labelContent !== "string" && typeof labelContent !== "number" ? labelContent : <Text
              fontRole="ui"
          {...(railChip ? { numberOfLines: 1 } : {})}
          style={[
            {
              color: selectedContent ?? (chips ? indicatorColor : resolveColorReference(selectionControlRecipe.label.color, theme.palette)),
              fontWeight: selected
                ? selectionControlRecipe.label.checkedFontWeight
                : selectionControlRecipe.label.fontWeight,
            },
          ]}
          variant={chips ? chipMetrics.textVariant : metrics.labelVariant}
        >
          {labelContent ?? label}
        </Text>}
        {description ? (
          <Text
            style={[
              {
                color: resolveColorReference(
                  brandSelected ? selectionControlRecipe.states.selectedBrand.content : selectionControlRecipe.description.color,
                  theme.palette,
                ),
              },
            ]}
            variant={metrics.descriptionVariant}
          >
            {description}
          </Text>
        ) : null}
      </View>
      </InheritedTextColorContext.Provider>
    </PressableSurface>
  );
  if (!action) return target;
  // The selection target owns its accessible label; the action is a separate sibling
  // so rename/manage never changes the selected option or nests a button in a radio.
  return <View {...(onRailLayout ? { onLayout: onRailLayout } : {})} style={[{
    alignItems: "center", alignSelf: hugsLabel ? "flex-start" : "stretch", flexDirection: "row", direction: theme.environment.direction,
    minHeight: rowMinHeight,
    flexGrow: presentation === "card" ? 1 : undefined,
    ...frameStyle,
    opacity: disabled ? selectionControlRecipe.states.disabledOpacity : 1,
  }, layoutStyle]}>
    {target}
    <View style={{ paddingEnd: spacing.xs }}><Button tone="ghost" size="small"
      disabled={disabled || action.disabled === true} accessibilityLabel={action.accessibilityLabel} onPress={action.onAction}>{action.label}</Button></View>
  </View>;
}

export type CheckboxProps = ChoiceVisualProps & Readonly<{
  label: string;
  checked?: CheckboxState;
  defaultChecked?: CheckboxState;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  description?: string;
  readOnlyLabel?: string;
  requiredLabel?: string;
  invalidLabel?: string;
  leading?: ReactNode;
  renderLeading?: (props: ChoiceVisualRenderProps) => ReactNode;
  renderIndicator?: (props: ChoiceVisualRenderProps) => ReactNode;
  accessibilityHint?: string;
}>;

export function Checkbox({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  description,
  readOnlyLabel,
  requiredLabel,
  invalidLabel,
  leading,
  renderLeading,
  renderIndicator,
  accessibilityHint,
  ...visual
}: CheckboxProps) {
  const [selected, setSelected] = useControllableState<CheckboxState>({
    ...(checked === undefined ? {} : { value: checked }),
    defaultValue: defaultChecked,
    ...(onCheckedChange === undefined
      ? {}
      : { onChange: (next: CheckboxState) => onCheckedChange(next === true) }),
  });
  return (
    <ChoiceRow
      {...visual}
      accessibilityHint={accessibilityHint}
      checked={selected}
      description={description}
      disabled={disabled}
      indicator={visual.indicator ?? "default"}
      invalid={invalid}
      invalidLabel={invalidLabel}
      kind="checkbox"
      label={label}
      leading={leading}
      onActivate={() => setSelected(getCheckboxNextState(selected))}
      readOnly={readOnly}
      readOnlyLabel={readOnlyLabel}
      renderIndicator={renderIndicator}
      renderLeading={renderLeading}
      required={required}
      requiredLabel={requiredLabel}
    />
  );
}

export type RadioProps = ChoiceVisualProps & Readonly<{
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: true) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  description?: string;
  readOnlyLabel?: string;
  requiredLabel?: string;
  invalidLabel?: string;
  leading?: ReactNode;
  renderLeading?: (props: ChoiceVisualRenderProps) => ReactNode;
  renderIndicator?: (props: ChoiceVisualRenderProps) => ReactNode;
  accessibilityHint?: string;
}>;

/** Standalone native radio item. Prefer RadioGroup when group state is owned here. */
export function Radio({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  description,
  readOnlyLabel,
  requiredLabel,
  invalidLabel,
  leading,
  renderLeading,
  renderIndicator,
  accessibilityHint,
  ...visual
}: RadioProps) {
  const [selected, setSelected] = useControllableState<boolean>({
    ...(checked === undefined ? {} : { value: checked }),
    defaultValue: defaultChecked,
    ...(onCheckedChange === undefined
      ? {}
      : { onChange: (next: boolean) => next && onCheckedChange(true) }),
  });
  return (
    <ChoiceRow
      {...visual}
      accessibilityHint={accessibilityHint}
      checked={selected}
      description={description}
      disabled={disabled}
      indicator={visual.indicator ?? "default"}
      invalid={invalid}
      invalidLabel={invalidLabel}
      kind="radio"
      label={label}
      leading={leading}
      onActivate={() => setSelected(true)}
      readOnly={readOnly}
      readOnlyLabel={readOnlyLabel}
      renderIndicator={renderIndicator}
      renderLeading={renderLeading}
      required={required}
      requiredLabel={requiredLabel}
    />
  );
}

export type RadioGroupItem<Value extends string = string> = Readonly<{
  value: Value;
  label: string;
  description?: string;
  disabled?: boolean;
  accessibilityHint?: string;
  leading?: ReactNode;
  action?: Readonly<{ label: string; accessibilityLabel?: string; onAction: () => void; disabled?: boolean }>;
}>;

type ChoiceGroupVisualProps = ChoiceVisualProps & Readonly<{
  orientation?: SelectionOrientation;
  /**
   * `presentation="grouped"` only: `card` (default) draws the group's card, `none` leaves the card to a host that
   * already is one (selectionGroupRecipe.grouped).
   */
  groupedSurface?: SelectionGroupSurface;
  /** Equal-width responsive options, measured and arranged by the shared Grid. */
  grid?: GridDescriptor;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  description?: string;
  error?: string;
  required?: boolean;
  requiredLabel?: string;
  readOnlyLabel?: string;
  invalidLabel?: string;
}>;

type RadioGroupCollectionProps<Value extends string> = Readonly<{ items: readonly RadioGroupItem<Value>[] }>;

export type RadioGroupProps<Value extends string = string> = ChoiceGroupVisualProps &
  RadioGroupCollectionProps<Value> & Readonly<{
    label?: string | undefined;
    accessibilityLabel?: string | undefined;
    value?: Value | null;
    defaultValue?: Value | null;
    onValueChange?: (value: Value | null) => void;
    /** One horizontal line of cards or chips, without grid; the selected item stays visible. */
    overflow?: SelectionGroupOverflow;
    /** Brand fill uses primary/onPrimary; brand-outline keeps canvas and emphasizes the primary border. */
    selectionTone?: "neutral" | "brand" | "brand-outline";
    /** Visual preview only; the string label remains the accessible name. */
    renderLabel?: (item: RadioGroupItem<Value>) => ReactNode;
    renderLeading?: (item: RadioGroupItem<Value>, props: ChoiceVisualRenderProps) => ReactNode;
    renderIndicator?: (item: RadioGroupItem<Value>, props: ChoiceVisualRenderProps) => ReactNode;
  }>;

type ChipRail = Readonly<{
  ref: React.RefObject<ComponentRef<typeof ScrollView> | null>;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onViewportLayout: (event: LayoutChangeEvent) => void;
  onContentSizeChange: (width: number, height: number) => void;
  itemLayout: (id: string) => (event: LayoutChangeEvent) => void;
  reveal: (id: string) => void;
}>;

type ChipRailOptions = Readonly<{
  selected?: string | null;
  /** The options' values in order. */
  order?: string;
  /** Padding of the scroll content around the options. */
  inset?: number;
  /** Wait for the content's size: a scrollTo before it is clamped. */
  waitsForContent?: boolean;
}>;

/**
 * Measures a sideways row's options and scrolls the least distance that shows one (resolveScrollRevealOffset). The selected
 * one is brought in when the choice or the options change. When only sizes change (a longer name, a count, a narrower
 * screen) it stays in view only if it was before, so the reader's own scroll is kept. Web: useChosenInRail.
 */
function useChipRail(enabled: boolean, { selected, order, inset = selectionGroupRecipe.overflow.scrollInset, waitsForContent = true }: ChipRailOptions = {}): ChipRail | undefined {
  const { environment } = useHjmNativeTheme();
  const { direction } = environment;
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const at = useScrollerState(ref, () => ({
    /** Distance from the reading start (reading-scroll.ts); `left` is the same place in content coordinates. */
    offset: 0,
    viewport: 0,
    contentWidth: 0,
    rects: {} as Record<string, Readonly<{ x: number; width: number }>>,
    inView: true,
  }));
  const left = () => physicalScrollOffset(at().offset, at().contentWidth, at().viewport, direction);
  useEffect(() => { at().inView = true; if (enabled && selected) rail?.reveal(selected); }, [enabled, selected, order]);
  if (!enabled) return undefined;
  const target = (id: string) => {
    const rect = at().rects[id];
    // A right-to-left row's place is counted back from the content's width, and iOS moves a short one off its start if asked.
    if (!rect || at().viewport <= 0 || (direction === "rtl" && at().contentWidth <= at().viewport)) return undefined;
    // Layout x is inside the padded content row; the scroll offset counts the content padding too.
    return resolveScrollRevealOffset(left(), at().viewport, rect.x + inset, rect.width, inset, direction);
  };
  const note = () => {
    const next = selected ? target(selected) : undefined;
    if (next !== undefined) at().inView = Math.abs(next - left()) < 1;
  };
  const follow = () => { if (!selected) return; if (at().inView) rail.reveal(selected); else note(); };
  const rail: ChipRail = {
    ref,
    onScroll: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
      at().offset = direction === "ltr" ? contentOffset.x : readingScrollOffset(contentOffset.x, contentSize.width, layoutMeasurement.width, direction);
      note();
    },
    onViewportLayout: event => { at().viewport = event.nativeEvent.layout.width; follow(); },
    onContentSizeChange: width => { at().contentWidth = width; follow(); },
    itemLayout: id => event => { const { x, width } = event.nativeEvent.layout; if (width <= 0) return; at().rects[id] = { x, width }; if (id === selected) follow(); },
    reveal: id => {
      const next = target(id);
      if (next === undefined || (waitsForContent && selected && at().contentWidth <= 0)) return;
      if (next !== left()) {
        at().offset = direction === "ltr" ? next : at().contentWidth - at().viewport - next;
        ref.current?.scrollTo({ x: scrollToX(next, at().contentWidth, at().viewport, direction), animated: false });
      }
      if (id !== selected) note();
    },
  };
  return rail;
}

function ChoiceGroupFrame({
  label,
  accessibilityLabel,
  required,
  requiredLabel,
  readOnly,
  readOnlyLabel,
  disabled,
  description,
  error,
  role,
  orientation,
  presentation,
  groupedSurface,
  size,
  grid,
  layoutStyle,
  rail,
  children,
}: Readonly<{
  label?: string | undefined;
  accessibilityLabel?: string | undefined;
  required: boolean;
  requiredLabel?: string | undefined;
  readOnly: boolean;
  readOnlyLabel?: string | undefined;
  disabled: boolean;
  description?: string | undefined;
  error?: string | undefined;
  role?: "radiogroup" | undefined;
  orientation: SelectionOrientation;
  grid?: GridDescriptor | undefined;
  presentation: SelectionControlPresentation;
  groupedSurface: SelectionGroupSurface | undefined;
  size: SelectionControlSize;
  layoutStyle?: HjmCompositionStyleProp | undefined;
  /** Chip rail for overflow="scroll"; the frame owns the scroll view and its inset. */
  rail?: ChipRail | undefined;
  children: ReactNode;
}>) {
  const theme = useHjmNativeTheme();
  const id = useId().replaceAll(":", "");
  const labelId = `${id}-label`;
  const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Choice group");
  const announcedName = [
    accessibleName,
    required ? requiredLabel ?? "*" : undefined,
    readOnly ? readOnlyLabel : undefined,
  ].filter(Boolean).join(", ");
  const gap = selectionGroupRecipe.orientations[orientation].gap[presentation];
  if (groupedSurface !== undefined && presentation !== "grouped") {
    throw new TypeError('groupedSurface requires presentation="grouped"');
  }
  // Web draws the grouped card on the items list (.hjm-radio-group[data-presentation="grouped"]); Native drew none, so
  // the rows floated on the page (2026-12-07). Rows share edges inside it and the card clips the first and last fill.
  const groupedCard = presentation === "grouped" ? selectionGroupRecipe.grouped.surfaces[groupedSurface ?? "card"] : null;
  const vertical = !(orientation === "horizontal" && theme.environment.textScale < 1.6);
  const metrics = selectionControlRecipe.sizes[size];
  // Between stacked grouped rows: a rule from the label's start (row padding + mark + gap) to the trailing padding, as a List draws.
  const separator = presentation === "grouped" && vertical ? <View accessible={false} importantForAccessibility="no-hide-descendants"
    style={{ height: selectionGroupRecipe.grouped.separator.width, marginStart: metrics.paddingHorizontal + metrics.control + metrics.gap, marginEnd: metrics.paddingHorizontal,
      backgroundColor: resolveColorReference(selectionGroupRecipe.grouped.separator.color, theme.palette) }} /> : null;
  const rows = separator ? Children.toArray(children).map((child, index) => <Fragment key={index}>{index > 0 ? separator : null}{child}</Fragment>) : children;
  useFieldErrorAnnouncement(error);
  const errorLine = useFieldErrorReveal(error);
  return (
    <View
      accessibilityHint={[error ?? description, readOnly ? readOnlyLabel : undefined]
        .filter(Boolean).join(". ") || undefined}
      accessibilityLabel={announcedName}
      accessibilityLabelledBy={label ? labelId : undefined}
      accessibilityRole={role}
      accessibilityState={{ disabled: disabled || readOnly }}
      accessibilityValue={error ? { text: error } : undefined}
      style={[{ direction: theme.environment.direction, gap: selectionGroupRecipe.supportGap }, layoutStyle]}
    >
      {label ? (
        <Text nativeID={labelId} tone="primary" variant={selectionGroupRecipe.label.textVariant}>
          {label}{required ? requiredLabel ? ` (${requiredLabel})` : " *" : ""}
        </Text>
      ) : null}
      {/* selectionGroupRecipe.slots order label → description → items → error, as Web RadioGroup/CheckboxGroup.
          Until 2026-10-06 Native put the description under the options. It stays beside an error (field.md): removing
          the line above moved every option up just as the user reached for one. */}
      {description ? (
        <Text tone="muted" variant={selectionGroupRecipe.description.textVariant}>{description}</Text>
      ) : null}
      {rail ? (
        // Same scroller as SegmentedControl overflow="scroll": the scroll view reads in the row's direction, so it opens
        // at the first option (reading-scroll.ts). selectionGroupRecipe.overflow.scrollInset pads every side (focus ring, chip hit slop, equal end
        // gap) and the negative margin keeps the chips aligned with the column.
        <ScrollView
          ref={rail.ref}
          horizontal
          keyboardShouldPersistTaps="handled"
          onScroll={rail.onScroll}
          onContentSizeChange={rail.onContentSizeChange}
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          onLayout={rail.onViewportLayout}
          style={{ direction: theme.environment.direction, flexGrow: 0, margin: -selectionGroupRecipe.overflow.scrollInset }}
          contentContainerStyle={{ padding: selectionGroupRecipe.overflow.scrollInset }}
        >
          <View style={{ direction: theme.environment.direction, flexDirection: "row", flexWrap: "nowrap", gap }}>
            <RailChipWidthContext.Provider value={chipRecipe.railMaxWidth}>{children}</RailChipWidthContext.Provider>
          </View>
        </ScrollView>
      ) : grid ? <Grid {...grid}>{children}</Grid> : (
        <View style={{
          direction: theme.environment.direction,
          flexDirection: presentation === "chips" || !vertical ? "row" : "column",
          // A row wraps, as Web; without it options past the width were cut off.
          flexWrap: presentation === "chips" || !vertical ? "wrap" : undefined,
          gap,
          rowGap: selectionGroupRecipe.orientations.vertical.gap[presentation],
          ...(groupedCard ? {
            overflow: "hidden" as const,
            backgroundColor: resolveColorReference(groupedCard.background, theme.palette),
            borderColor: resolveColorReference(groupedCard.border, theme.palette),
            borderWidth: groupedCard.borderWidth,
            borderRadius: theme.tokens.radius[groupedCard.radius],
          } : {}),
        }}>
          {rows}
        </View>
      )}
      {error ? (
        <Text ref={errorLine} accessibilityLiveRegion="assertive" accessibilityRole="alert" tone="danger" variant={selectionGroupRecipe.error.textVariant}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function RadioGroup<Value extends string = string>(props: RadioGroupProps<Value>) {
  const {
  label,
  accessibilityLabel,
  items,
  value,
  defaultValue,
  onValueChange,
  required = false,
  disabled = false,
  readOnly = false,
  invalid = false,
  description,
  error,
  requiredLabel,
  readOnlyLabel,
  invalidLabel,
  orientation = selectionGroupBehaviorDefaults.orientation,
  grid,
  overflow = selectionGroupRecipe.overflow.default,
  presentation = selectionGroupRecipe.defaults.presentation,
  groupedSurface,
  size = selectionControlRecipe.defaults.size,
  indicator = "default",
  selectionTone = "neutral",
  renderLeading,
  renderLabel,
  renderIndicator,
  layoutStyle,
  ...slotStyles
} = props;
  // Removed aliases must not silently change the selected collection in JavaScript callers.
  if ("options" in props || !Array.isArray(items)) throw new TypeError("RadioGroup requires items; options was removed");
  const resolvedItems = items;
  const selectionItems = resolvedItems.map((item) => ({
    id: item.value,
    label: item.label,
    ...(item.description === undefined ? {} : { description: item.description }),
    ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
  }));
  validateSelectionItems(selectionItems);
  if (value !== undefined) validateRadioSelection(selectionItems, value);
  const initialRef = useRef<Readonly<{ value: Value | null }> | null>(null);
  initialRef.current ??= {
    value: resolveInitialRadioValue(selectionItems, value ?? defaultValue, required),
  };
  const [storedValue, setSelected] = useControllableState<Value | null>({
    ...(value === undefined ? {} : { value }),
    defaultValue: initialRef.current.value,
    ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
  });
  const selected = reconcileRadioSelection(selectionItems, storedValue, required);
  // A radio group is one tab stop: the selected option holds it, or the first
  // enabled option when nothing is selected yet.
  const webTabStop = resolveRadioTabStop(selectionItems, selected);
  useEffect(() => {
    if (value === undefined && selected !== storedValue) setSelected(selected);
  }, [selected, setSelected, storedValue, value]);
  if (overflow === "scroll" && (grid || !["card", "chips"].includes(presentation))) {
    throw new TypeError('RadioGroup overflow="scroll" requires card or chips without grid');
  }
  const rail = useChipRail(overflow === "scroll", { selected, order: items.map(item => item.value).join("\n") });
  const hasError = invalid || error !== undefined;
  return (
    <ChoiceGroupFrame
      accessibilityLabel={accessibilityLabel}
      description={description}
      disabled={disabled}
      error={error}
      label={label}
      orientation={orientation}
      grid={grid}
      rail={rail}
      presentation={presentation}
      groupedSurface={groupedSurface}
      size={size}
      readOnly={readOnly}
      readOnlyLabel={readOnlyLabel}
      required={required}
      requiredLabel={requiredLabel}
      role="radiogroup"
      layoutStyle={layoutStyle}
    >
      {resolvedItems.map((item) => {
        const optionDisabled = disabled || item.disabled === true;
        const optionSelected = selected === item.value;
        return (
          <ChoiceRow
            {...slotStyles}
            key={item.value}
            onRailLayout={rail?.itemLayout(item.value)}
            onRailFocus={() => rail?.reveal(item.value)}
            accessibilityHint={item.accessibilityHint}
            checked={optionSelected}
            description={item.description}
            disabled={optionDisabled}
            indicator={indicator}
            invalid={hasError}
            invalidLabel={invalidLabel ?? error}
            kind="radio"
            fillCell={grid !== undefined}
            inFlow={orientation === "horizontal" && grid === undefined && overflow !== "scroll"}
            selectionTone={selectionTone}
            label={item.label}
            labelContent={renderLabel?.(item)}
            {...(item.action ? { action: item.action } : {})}
            leading={item.leading}
            onActivate={() => setSelected(item.value)}
            webTabIndex={!optionDisabled && !readOnly && item.value === webTabStop ? 0 : -1}
            presentation={presentation}
            readOnly={readOnly}
            readOnlyLabel={readOnlyLabel}
            renderIndicator={renderIndicator ? (props) => renderIndicator(item, props) : undefined}
            renderLeading={renderLeading ? (props) => renderLeading(item, props) : undefined}
            required={required}
            requiredLabel={requiredLabel}
            size={size}
          />
        );
      })}
    </ChoiceGroupFrame>
  );
}

export type CheckboxGroupProps<Value extends string = string> = ChoiceGroupVisualProps &
  CheckboxGroupSelection<Value> & Readonly<{
    label?: string;
    accessibilityLabel?: string;
    /**
     * Chip line overflow, the same meaning as SegmentedControl `overflow`: `wrap` (default) breaks onto more lines,
     * `scroll` keeps one horizontal line and scrolls a focused chip into view. Requires `presentation="chips"`
     * without `grid`.
     */
    overflow?: SelectionGroupOverflow;
    /** As RadioGroup: brand fill uses primary/onPrimary; brand-outline keeps canvas and emphasizes the primary border. */
    selectionTone?: "neutral" | "brand" | "brand-outline";
    items: readonly SelectionItemDescriptor<Value>[];
    renderLeading?: (item: SelectionItemDescriptor<Value>, props: ChoiceVisualRenderProps) => ReactNode;
    renderIndicator?: (item: SelectionItemDescriptor<Value>, props: ChoiceVisualRenderProps) => ReactNode;
  }>;

/** Validated controlled/uncontrolled checkbox collection using immutable Sets. */
export function CheckboxGroup<Value extends string = string>({
  label,
  accessibilityLabel,
  items,
  value,
  defaultValue = new Set<Value>(),
  onValueChange,
  required = false,
  disabled = false,
  readOnly = false,
  invalid = false,
  description,
  error,
  requiredLabel,
  readOnlyLabel,
  invalidLabel,
  orientation = selectionGroupBehaviorDefaults.orientation,
  grid,
  presentation = selectionGroupRecipe.defaults.presentation,
  groupedSurface,
  overflow = selectionGroupRecipe.overflow.default,
  size = selectionControlRecipe.defaults.size,
  indicator = "default",
  selectionTone = "neutral",
  renderLeading,
  renderIndicator,
  layoutStyle,
  ...slotStyles
}: CheckboxGroupProps<Value>) {
  validateSelectionItems(items);
  if (overflow === "scroll" && (presentation !== "chips" || grid)) {
    throw new TypeError('CheckboxGroup overflow="scroll" requires presentation="chips" without grid');
  }
  const rail = useChipRail(overflow === "scroll");
  if (value !== undefined) validateCheckboxSelection(items, value);
  const [storedValue, setSelected] = useControllableState<ReadonlySet<Value>>({
    ...(value === undefined ? {} : { value }),
    defaultValue,
    ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
  });
  const selected = reconcileCheckboxSelection(items, storedValue);
  useEffect(() => {
    if (value === undefined && selected !== storedValue) setSelected(selected);
  }, [selected, setSelected, storedValue, value]);
  const hasError = invalid || error !== undefined;
  return (
    <ChoiceGroupFrame
      accessibilityLabel={accessibilityLabel}
      description={description}
      disabled={disabled}
      error={error}
      label={label}
      orientation={orientation}
      grid={grid}
      presentation={presentation}
      groupedSurface={groupedSurface}
      size={size}
      readOnly={readOnly}
      readOnlyLabel={readOnlyLabel}
      required={required}
      requiredLabel={requiredLabel}
      layoutStyle={layoutStyle}
      rail={rail}
    >
      {items.map((item) => {
        const optionDisabled = disabled || item.disabled === true;
        const optionSelected = selected.has(item.id);
        return (
          <ChoiceRow
            {...slotStyles}
            key={item.id}
            checked={optionSelected}
            description={item.description}
            disabled={optionDisabled}
            indicator={indicator}
            invalid={hasError}
            invalidLabel={invalidLabel ?? error}
            kind="checkbox"
            selectionTone={selectionTone}
            fillCell={grid !== undefined}
            inFlow={orientation === "horizontal" && grid === undefined && overflow !== "scroll"}
            label={item.label}
            onActivate={() => setSelected(toggleCheckboxSelection(items, selected, item.id))}
            presentation={presentation}
            readOnly={readOnly}
            readOnlyLabel={readOnlyLabel}
            renderIndicator={renderIndicator ? (props) => renderIndicator(item, props) : undefined}
            renderLeading={renderLeading ? (props) => renderLeading(item, props) : undefined}
            required={required}
            requiredLabel={requiredLabel}
            size={size}
            onRailLayout={rail?.itemLayout(item.id)}
            onRailFocus={rail ? () => rail.reveal(item.id) : undefined}
          />
        );
      })}
    </ChoiceGroupFrame>
  );
}

type SwitchBaseProps = Omit<
  NativeSwitchProps,
  | "accessibilityHint"
  | "accessibilityLabel"
  | "defaultValue"
  | "onValueChange"
  | "style"
  | "value"
> &
  Readonly<{
    label: string;
    /** Use inside a labelled ListRow; the accessible name and hint remain present. */
    labelVisibility?: "visible" | "hidden";
    description?: string;
    presentation?: SwitchPresentation;
    size?: SwitchSize;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

type SwitchCanonicalStateProps = Readonly<{
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  value?: never;
  defaultValue?: never;
  onValueChange?: never;
}>;

export type SwitchProps = SwitchBaseProps & SwitchCanonicalStateProps;

/**
 * The track and thumb of Switch, drawn here on every platform (2026-12-23). The platform switches could not show the
 * recipe: iOS UISwitch keeps its own size and Android's its own thumb travel, and neither gives an off track with 3:1
 * against the page.
 */
function SwitchTrack({ on, disabled, size }: Readonly<{ on: boolean; disabled: boolean; size: SwitchSize }>) {
  const { environment, palette } = useHjmNativeTheme();
  const { colors, thumbShadow, thumbSpring } = switchRecipe;
  const { width, height, thumb, inset } = switchRecipe.sizes[size];
  const [progress] = useState(() => new Animated.Value(on ? 1 : 0));
  const drawn = useRef(on);
  useEffect(() => {
    if (environment.reducedMotion) { drawn.current = on; settleValue(progress, on ? 1 : 0); return; }
    // The first render already stands at its value.
    if (drawn.current === on) return;
    drawn.current = on;
    Animated.spring(progress, { toValue: on ? 1 : 0, ...spring[thumbSpring], useNativeDriver: true }).start();
  }, [environment.reducedMotion, on, progress, thumbSpring]);
  useEffect(() => () => progress.stopAnimation(), [progress]);
  const travel = (width - thumb - 2 * inset) * (environment.direction === "rtl" ? -1 : 1);
  return (
    <View style={{ direction: environment.direction, width, height, borderRadius: height / 2, overflow: "hidden", padding: inset, backgroundColor: resolveColorReference(disabled ? colors.trackOffDisabled : colors.trackOff, palette) }}>
      <Animated.View style={{ position: "absolute", inset: 0, borderRadius: height / 2, opacity: progress, backgroundColor: resolveColorReference(disabled ? colors.trackOnDisabled : colors.trackOn, palette) }} />
      <Animated.View style={{
        ...resolveNativeThumbStyle(thumbShadow),
        width: thumb, height: thumb, borderRadius: thumb / 2,
        backgroundColor: disabled ? resolveColorReference(colors.thumbDisabled, palette) : resolveSwitchThumbColor(on, palette),
        transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, travel] }) }],
      }} />
    </View>
  );
}

export function Switch({
  label,
  labelVisibility = "visible",
  presentation = switchRecipe.presentationDefaults.native,
  testID,
  description,
  size = switchRecipe.defaults.size,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  layoutStyle,
  ...props
}: SwitchProps) {
  assertNoRemovedStyleProps("Switch", props, ["style"]);
  // Reject old JavaScript callers rather than silently dropping their controlled state.
  if (["value", "defaultValue", "onValueChange"].some(key => key in props)) {
    throw new TypeError("Switch no longer accepts value/defaultValue/onValueChange; use checked/defaultChecked/onCheckedChange");
  }

  const { environment } = useHjmNativeTheme();
  const stacked = presentation === "row" && labelVisibility === "visible"
    && environment.textScale >= switchRecipe.stackedTextScale;
  const twoLine = Boolean(description) && labelVisibility === "visible";
  const [enabled, setEnabled] = useControllableState({
    ...(checked === undefined ? {} : { value: checked }),
    defaultValue: (defaultChecked ?? false),
    ...(onCheckedChange === undefined
      ? {}
      : { onChange: onCheckedChange }),
  });
  const haptics = useHaptics();
  const toggle = () => { haptics("selection"); setEnabled(!enabled); };
  return (
    <Pressable
      testID={testID}
      accessibilityHint={accessibilityHint ?? description}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled, disabled }}
      {...webOnly(webChoiceProps({ kind: "checkbox", checked: enabled, disabled, readOnly: false,
        onActivate: toggle }))}
      disabled={disabled}
      onPress={toggle}
      style={({ pressed }) => [
        minimumTargetStyle,
        {
          alignItems: stacked ? "flex-start" : "center",
          alignSelf: presentation === "row" ? "stretch" : "flex-start",
          direction: environment.direction,
          flexDirection: stacked ? "column" : "row",
          gap: spacing.sm,
          // A described row pads its copy (switchRecipe.rowPaddingVertical) so stacked rows need no gap;
          // a hidden label (ListRow trailing) keeps the single control height, as on Web.
          minHeight: twoLine
            ? switchRecipe.rowTwoLineMinHeight
            : switchRecipe.rowMinHeight,
          paddingVertical: twoLine ? switchRecipe.rowPaddingVertical : 0,
          opacity: pressed ? switchRecipe.states.pressedOpacity : 1,
        },
        layoutStyle,
      ]}
    >
      {/* Only the label fades. Fading the whole row made on and off nearly
          identical, which is why the recipe's disabled colours swap hue instead. */}
      {labelVisibility === "visible" ? <View
        style={{
          flex: stacked || presentation === "inline" ? undefined : 1,
          gap: spacing.xxs,
          opacity: disabled ? switchRecipe.states.disabledOpacity : 1,
        }}
      >
        <Text fontRole="ui" tone="body" variant={presentation === "row" ? switchRecipe.rowLabelTextVariant : "bodyLarge"}>{label}</Text>
        {description ? (
          <Text tone="muted" variant="caption">{description}</Text>
        ) : null}
      </View> : null}
      <View {...props} aria-hidden accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        <SwitchTrack on={enabled} disabled={disabled} size={size} />
      </View>
    </Pressable>
  );
}

export type SegmentedControlItem<Value extends string = string> = Readonly<{
  value: Value;
  label: string;
  /** Full spoken name when the visible label is abbreviated. */
  accessibilityLabel?: string;
  disabled?: boolean;
  leading?: ReactNode;
  renderLeading?: (props: SegmentedControlLeadingRenderProps) => ReactNode;
}>;

export type SegmentedControlLeadingRenderProps = Readonly<{
  selected: boolean;
  disabled: boolean;
  color: string;
  size: number;
}>;

type SegmentedControlCollectionProps<Value extends string> = Readonly<{ items: readonly SegmentedControlItem<Value>[] }>;

export type SegmentedControlProps<Value extends string = string> =
  SegmentedControlCollectionProps<Value> & Readonly<{
    label: string;
    /**
     * Controlled `null` selects nothing, for `pills` only: a filter that pages its options (a decade of seasons) shows no pill
     * while the chosen value is on another page. Connected/text switches always show the current view (2026-11-04).
     */
    value?: Value | null;
    defaultValue?: Value;
    onValueChange?: (value: Value) => void;
    size?: SegmentedControlSize;
    presentation?: "connected" | "pills" | "text";
    /** Ink of the chosen connected label: `brand` (default) or the text colour. Pills wear the chosen Chip's plate in both. */
    selectionTone?: "neutral" | "brand";
    textEmphasis?: "regular" | "strong";
    /** `slide` (default) moves one selection mark between the options, never labels or hit targets; `none` swaps it in place. */
    selectionMotion?: "none" | "slide";
    disabled?: boolean;
    /** Pills wrap by default; a rail keeps one row while actions remain outside the selection group. */
    overflow?: "wrap" | "scroll";
    actions?: ReactNode;
    testID?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

/** A pill's visible plate inside its 44pt touch box. */
function resolvePillRect(item: SelectionRect): SelectionRect {
  const { inset } = segmentedControlRecipe.pills;
  return { ...item, y: item.y + inset, height: item.height - 2 * inset };
}

/** Without options only the row's `actions` remain, as Tabs. */
export function SegmentedControl<Value extends string = string>(props: SegmentedControlProps<Value>) {
  if (Array.isArray(props.items) && props.items.length === 0) return props.actions ? <View style={props.layoutStyle}>{props.actions}</View> : null;
  return <FilledSegmentedControl {...props} />;
}

function FilledSegmentedControl<Value extends string = string>(props: SegmentedControlProps<Value>) {
  const {
  label,
  items,
  value,
  defaultValue,
  onValueChange,
  size = segmentedControlRecipe.defaults.size,
  presentation = "connected",
  // `brand` writes the chosen label in the brand colour; `neutral` keeps the same thumb with the text colour (2027-01-01).
  selectionTone = "brand",
  textEmphasis = "strong",
  selectionMotion: suppliedSelectionMotion,
  disabled = false,
  layoutStyle,
  overflow = "wrap", actions, testID,
} = props;
  // Removed aliases must not silently change the selected collection in JavaScript callers.
  if ("options" in props || !Array.isArray(items)) throw new TypeError("SegmentedControl requires items; options was removed");

  const pills = presentation === "pills";
  const textOnly = presentation === "text";
  const resolvedItems = items;
  const theme = useHjmNativeTheme();
  const { environment } = theme;
  const sizeContract = segmentedControlRecipe.sizes[size];
  // Pills keep their row at large text (segmentedControlRecipe.pills.largeTextLayout, 1.13.1): they wrap in a
  // block and stay one line in a rail. Stacking them made a filter rail a ~440pt column (utilverse, 2026-10-06).
  const stacked = !pills && !textOnly && segmentedControlRecipe.adaptive.largeTextLayout === "stacked"
    && environment.textScale >= segmentedControlRecipe.adaptive.stackAtFontScale;
  // Connected options sit inside the track, so the option height is the shared control height minus the track
  // inset; the outer box then matches Button/Chip of the same size (segmentedControlRecipe.sizes, 2026-10-17).
  // Vertical-only slop restores the 44 target; options are 4 apart, so horizontal slop would overlap a neighbour.
  const outerHeight = visibleControlHeight(sizeContract.height, environment.minimumVisualTarget);
  // Stacked rows (large text) sit 4 apart vertically, so each option keeps a full 44 box and no slop instead.
  const itemMinHeight = stacked ? control.minTouchTarget
    : outerHeight - 2 * (segmentedControlRecipe.container.padding + segmentedControlRecipe.container.borderWidth);
  const outerSlop = Math.max(0, (control.minTouchTarget - outerHeight) / 2);
  const itemHitSlop = Math.max(0, (control.minTouchTarget - itemMinHeight) / 2);
  const descriptors = resolvedItems.map((item) => ({
      id: item.value,
      label: item.label,
      ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
    }));
  const collectionFallback = resolveInitialTabValue(descriptors);
  if (collectionFallback === undefined) throw new Error("SegmentedControl requires an enabled option");
  if (value === null && !pills) throw new TypeError("SegmentedControl value null (no selection) is only for pills");
  if (value !== undefined && value !== null) resolveInitialTabValue(descriptors, value);
  const initialRef = useRef<Readonly<{ value: Value }> | null>(null);
  if (initialRef.current === null) {
    const initial = resolveInitialTabValue(descriptors, value ?? defaultValue);
    if (initial === undefined) throw new Error("SegmentedControl requires an enabled option");
    initialRef.current = { value: initial };
  }
  const empty = value === null;
  // A controlled `null` stays controlled: passing nothing would flip the state hook to uncontrolled whenever a paged
  // filter moved between a page with its value and one without (2026-11-04 render error). `empty` hides the stand-in.
  const [storedValue, setSelected] = useControllableState({
    ...(value === undefined ? {} : { value: value ?? collectionFallback }),
    defaultValue: initialRef.current.value,
    ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
  });
  const storedValueValid = descriptors.some(
    (item) => item.id === storedValue && !item.disabled,
  );
  const selected: Value | null = empty ? null : storedValueValid ? storedValue : collectionFallback;
  const controlled = value !== undefined;
  useEffect(() => {
    if (!controlled && !storedValueValid) setSelected(collectionFallback);
  }, [collectionFallback, controlled, setSelected, storedValueValid]);
  const haptics = useHaptics();
  const choose = (next: Value) => { if (next !== selected) haptics("selection"); setSelected(next); };
  const borderWidth = pills || textOnly ? 0 : segmentedControlRecipe.container.borderWidth;
  const selectionMotion = textOnly ? "none" : suppliedSelectionMotion ?? theme.designProfile?.interactions.selectionMotion ?? segmentedControlRecipe.defaults.selectionMotion;
  // Items report from the track's outer edge; an absolute mark inside PhysicalLayer starts inside its border.
  const resolveRect = pills
    ? resolvePillRect
    : borderWidth > 0
      ? (rect: SelectionRect): SelectionRect => ({ ...rect, x: rect.x - borderWidth, y: rect.y - borderWidth })
      : undefined;
  const indicator = useSelectionIndicator({ selected, items: resolvedItems.map(item => item.value), motion: selectionMotion, ...(resolveRect ? { resolveRect } : {}) });
  // Connected rows follow Web .hjm-segmented__items: items never shrink below their label (min-inline-size:
  // max-content), spare width is shared, and an over-wide row scrolls instead of breaking labels mid-word
  // (2026-10-17 review N6). Labels are not truncated; the horizontal scroll content leaves them unconstrained.
  const scrollRow = overflow === "scroll" || (!stacked && !pills && !textOnly);
  const rail = useChipRail(scrollRow, { selected, order: resolvedItems.map(item => item.value).join("\n"), inset: 0, waitsForContent: false });
  const hostRailWidth = useContext(RailChipWidthContext);
  const pillRailWidth = !pills ? null : scrollRow ? chipRecipe.railMaxWidth : hostRailWidth;
  const optionCorners = resolveOptionCorners(theme.tokens.radius);
  const containerStyle = {
          backgroundColor: pills || textOnly ? "transparent" : resolveColorReference(
            segmentedControlRecipe.container.background,
            theme.palette,
          ),
          borderColor: resolveColorReference(
            segmentedControlRecipe.container.border,
            theme.palette,
          ),
          // A capsule around stacked rows would round like a lozenge: the corner is that of one row.
          borderRadius: stacked
            ? Math.min(optionCorners.container, itemMinHeight / 2 + segmentedControlRecipe.container.padding + borderWidth)
            : optionCorners.container,
          borderWidth,
          direction: environment.direction,
  } as const;
  const rowStyle = {
          flexDirection: stacked ? "column" : "row",
          flexWrap: pills && !scrollRow ? "wrap" : "nowrap",
          gap: textOnly ? segmentedControlRecipe.text.gap : pills ? segmentedControlRecipe.pills.gap : segmentedControlRecipe.container.gap,
          padding: pills || textOnly ? 0 : segmentedControlRecipe.container.padding,
  } as const;
  const connectedRing = textOnly || pills ? 0 : segmentedControlRecipe.item.selectedBorderWidth;
  // Connected: a raised thumb in the groove. Pills: the plate of a chosen Chip, the same in both tones.
  const thumb = resolveSegmentedThumb(environment.theme, theme.palette.theme);
  const selectedBackground = pills ? resolveColorReference(segmentedControlRecipe.pills.selectedBackground, theme.palette) : thumb.background;
  const selectedContent = pills ? resolveColorReference(segmentedControlRecipe.pills.selectedContent, theme.palette)
    : selectionTone === "neutral" ? theme.colors.text : thumb.content;
  // Android draws an elevation shadow through a faded view, so a disabled thumb lies flat.
  const thumbLift = pills || textOnly || disabled ? null : resolveNativeThumbStyle(segmentedControlRecipe.item.thumbShadow);
  const pillPlate = (filled: boolean) => ({
    position: "absolute", borderRadius: segmentedControlRecipe.pills.radius, borderWidth: segmentedControlRecipe.pills.borderWidth,
    backgroundColor: filled ? selectedBackground : resolveColorReference(segmentedControlRecipe.pills.background, theme.palette),
    borderColor: filled ? selectedBackground : resolveColorReference(segmentedControlRecipe.pills.border, theme.palette),
  } as const);
  // The sliding mark passes over the other pills' plates and under every label, so once measured the plates are drawn
  // below the mark instead of inside their options.
  const plateBelow = (id: string) => pills && indicator.measured && indicator.rects[id] !== undefined;
  const content = (<>
      {indicator.measured ? <PhysicalLayer>
      {resolvedItems.map((item) => {
        if (!plateBelow(item.value)) return null;
        const { x, y, width, height } = resolvePillRect(indicator.rects[item.value]!);
        return <View key={`plate-${item.value}`} pointerEvents="none" accessible={false} style={{ ...pillPlate(false), left: x, top: y, width, height, opacity: disabled || item.disabled === true ? segmentedControlRecipe.item.disabledOpacity : 1 }} />;
      })}
        <Animated.View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{
          ...indicator.style,
          ...thumbLift,
          backgroundColor: selectedBackground,
          borderColor: resolveColorReference(segmentedControlRecipe.item.selectedBorder, theme.palette),
          borderRadius: pills ? segmentedControlRecipe.pills.radius : optionCorners.item,
          borderWidth: connectedRing,
          opacity: disabled ? segmentedControlRecipe.item.disabledOpacity : 1,
        }} />
      </PhysicalLayer> : null}
      {resolvedItems.map((item) => {
        const isSelected = item.value === selected;
        const optionDisabled = disabled || item.disabled === true;
        const contentColor = indicator.isPainted(item.value)
          ? selectedContent
          : resolveColorReference(segmentedControlRecipe.item.idleContent, theme.palette);
        const leadingColor = textOnly ? (isSelected ? theme.colors.text : theme.colors.textMuted) : contentColor;
        const leading = item.leading ?? item.renderLeading?.({
          selected: isSelected,
          disabled: optionDisabled,
          color: leadingColor,
          size: glyph.sm,
        });
        return (
          <Pressable
            key={item.value}
            onFocus={() => rail?.reveal(item.value)}
            onLayout={selectionMotion === "slide" || rail ? event => { indicator.onItemLayout(item.value)(event); rail?.itemLayout(item.value)(event); } : undefined}
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected, disabled: optionDisabled }}
            // RN Web does not forward checked state from accessibilityState. Share the
            // existing choice adapter so filter rails expose selection and one keyboard entry.
            {...webOnly(webChoiceProps({ kind: "radio", checked: isSelected, disabled: optionDisabled,
              readOnly: false, tabIndex: isSelected && !optionDisabled ? 0 : -1,
              onActivate: () => choose(item.value) }))}
            disabled={optionDisabled}
            hitSlop={pills || textOnly ? undefined : { top: itemHitSlop, bottom: itemHitSlop }}
            onPress={() => choose(item.value)}
            style={({ pressed }) => [
              {
                alignItems: "center",
                ...(isSelected && !indicator.measured ? thumbLift : null),
                backgroundColor: !textOnly && !pills && isSelected && !indicator.measured ? selectedBackground : "transparent",
                borderColor: isSelected && !indicator.measured
                  ? resolveColorReference(
                      segmentedControlRecipe.item.selectedBorder,
                      theme.palette,
                    )
                  : "transparent",
                borderRadius: optionCorners.item,
                // Every connected option reserves the ring inside its inset (Web draws it as an inset shadow), so
                // choosing one never widens it and moves the others.
                borderWidth: connectedRing,
                flexBasis: scrollRow ? "auto" : undefined,
                flexGrow: scrollRow && !pills && !textOnly ? 1 : undefined,
                flexShrink: scrollRow ? 0 : undefined,
                maxWidth: pills ? pillRailWidth ?? "100%" : undefined,
                // Leading artwork and its label share a row; column layout squeezed theme options.
                flexDirection: textOnly ? "column" : "row",
                gap: segmentedControlRecipe.item.gap,
                justifyContent: "center",
                minHeight: pills ? Math.max(segmentedControlRecipe.pills.minHeight, outerHeight + 2 * segmentedControlRecipe.pills.inset) : textOnly ? segmentedControlRecipe.text.minHeight : itemMinHeight,
                opacity: optionDisabled
                  ? segmentedControlRecipe.item.disabledOpacity
                  : pressed
                    ? segmentedControlRecipe.item.pressedOpacity
                    : 1,
                paddingHorizontal: textOnly ? 0 : pills ? segmentedControlRecipe.pills.paddingHorizontal[size] : sizeContract.paddingHorizontal - connectedRing,
                paddingVertical: pills ? segmentedControlRecipe.pills.inset : undefined,
                width: stacked ? "100%" : undefined,
              },
            ]}
          >
            {pills && !plateBelow(item.value) ? <View pointerEvents="none" accessible={false} style={{ ...pillPlate(isSelected), left: 0, right: 0, top: segmentedControlRecipe.pills.inset, bottom: segmentedControlRecipe.pills.inset }} /> : null}
            {leading ? (
              // A `leading` node gets the same colour and size as `renderLeading`: a bare glyph stayed black on the
              // brand fill beside its white label (2026-12-25 Utilverse).
              <GlyphAppearanceProvider color={leadingColor} size={glyph.sm}><IconInkProvider color={leadingColor}>
              <View
                accessibilityElementsHidden
                accessible={false}
                importantForAccessibility="no-hide-descendants"
              >
                {leading}
              </View>
              </IconInkProvider></GlyphAppearanceProvider>
            ) : null}
            <Text
              fontRole="ui"
              align="center"
              {...(pillRailWidth === null ? {} : { numberOfLines: 1 })}
              style={{
                ...(pillRailWidth === null ? {} : { flexShrink: 1, minWidth: 0 }),
                color: textOnly ? (isSelected ? theme.colors.text : theme.colors.textMuted) : contentColor,
                fontWeight: textOnly ? segmentedControlRecipe.text[textEmphasis][isSelected ? "selected":"idle"] : isSelected
                  ? segmentedControlRecipe.item.selectedFontWeight
                  : segmentedControlRecipe.item.fontWeight,
              }}
              tone={isSelected ? "brand" : "muted"}
              variant={textOnly ? "bodyLarge" : pills ? segmentedControlRecipe.pills.textVariant : sizeContract.textVariant}
            >
              {item.label}
            </Text>
            {textOnly ? <View accessible={false} style={{width:segmentedControlRecipe.text.indicatorWidth,height:segmentedControlRecipe.text.indicatorHeight,borderRadius:segmentedControlRecipe.text.indicatorRadius,backgroundColor:isSelected ? theme.colors.contentBrand:"transparent"}}/> : null}
          </Pressable>
        );
      })}
  </>);
  // The scroller clips its content, so it reaches `outerSlop` past the 36 track on each block side (negative
  // margin, no layout growth) and the options' vertical slop can complete the 44 target like Chip's hitSlop.
  // An explicit flexGrow:0 overrides Yoga's flex:1 shorthand. Apply it only without actions,
  // otherwise the radio rail collapses to zero while its fixed actions remain visible.
  const alone = actions == null;
  const frameStyle = [{ flexDirection: "row", direction: environment.direction, alignItems: "center", gap: spacing.xs }, layoutStyle] as const;
  // One tree with and without actions: a remounted ScrollView starts at 0 while the rail still remembers the old offset.
  // The outer view is the radio group itself until there are actions to stand beside it.
  if (rail) return (
    <View {...(alone ? { accessibilityLabel: label, accessibilityRole: "radiogroup" as const } : {})} testID={testID} style={alone ? [{ flexGrow: 0 }, layoutStyle] : frameStyle}>
    <View collapsable={false} {...(alone ? {} : { accessibilityLabel: label, accessibilityRole: "radiogroup" as const })} style={alone ? { flexShrink: 1 } : { flex: 1, minWidth: 0 }}>
      <ScrollView
        ref={rail.ref}
        horizontal
        keyboardShouldPersistTaps="handled"
        onScroll={rail.onScroll}
        onContentSizeChange={rail.onContentSizeChange}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        onLayout={rail.onViewportLayout}
        style={{ direction: environment.direction, flexGrow: 0, marginVertical: pills || textOnly ? 0 : -outerSlop }}
        // Grows to the viewport by layout alone: with a measured minimum width the segments were drawn narrow first (2026-12-23).
        contentContainerStyle={{ flexGrow: pills || textOnly ? 0 : 1, paddingVertical: pills || textOnly ? 0 : outerSlop }}
      >
        <View style={[containerStyle, rowStyle, { flexGrow: 1 }]}>{content}</View>
      </ScrollView>
    </View>
    {actions}
    </View>
  );
  const group = (
    <View accessibilityLabel={label} accessibilityRole="radiogroup" testID={alone ? testID : undefined} style={[containerStyle, rowStyle, alone ? layoutStyle : { flex: 1, minWidth: 0 }]}>
      {content}
    </View>
  );
  // Actions are siblings, not radio options, and stay visible while the filter row scrolls (Spint spot rail).
  return alone ? group : <View testID={testID} style={frameStyle}>{group}{actions}</View>;
}

type ChipBaseProps = Readonly<{
  label: string;
  size?: ChipSize;
  disabled?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** `none` keeps the pressed opacity and drops the shrink. */
  pressMotion?: PressMotion;
  /** Canonical layout-only placement. Controlled visual and state keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
  leadingStyle?: HjmCompositionStyleProp;
  indicatorStyle?: HjmCompositionStyleProp;
  trailingStyle?: HjmCompositionStyleProp;
  renderSelectionIndicator?: (props: Readonly<{
    selected: boolean;
    color: string;
    size: number;
  }>) => ReactNode;
}>;

type ActionChipProps = Readonly<{
  selectionTone?: never;
  selectionMode?: "action";
  selected?: never;
  onPress: (event: GestureResponderEvent) => void;
}>;

type SelectionChipProps = Readonly<{
  selectionMode: "single" | "multiple";
  /** Kept for compatibility: a selected chip is the solid primary plate in both values. */
  selectionTone?: "neutral" | "brand";
  /** Product-owned controlled selection. */
  selected: boolean;
  onPress: (selected: boolean, event: GestureResponderEvent) => void;
}>;

export type ChipProps = ChipBaseProps & (ActionChipProps | SelectionChipProps);

/** Action/filter chip with role-specific, controlled selection semantics. */
/** Forwards the host View ref so a chip can be a focus-return target (2026-10-16, DiscoveryGallery). */
export const Chip: ReturnType<typeof forwardRef<ComponentRef<typeof View>, ChipProps>> = forwardRef<ComponentRef<typeof View>, ChipProps>(function Chip({
  label,
  size = chipRecipe.defaults.size,
  disabled = false,
  leading,
  trailing,
  accessibilityLabel,
  accessibilityHint,
  layoutStyle,

  leadingStyle,
  indicatorStyle,
  trailingStyle,
  renderSelectionIndicator,
  selectionMode = "action",
  selectionTone = "neutral",
  selected,
  onPress,
  pressMotion,
}, ref) {
  const theme = useHjmNativeTheme();
  const haptics = useHaptics();
  const railWidth = useContext(RailChipWidthContext);

  const selectable = selectionMode !== "action";
  const active = selectable && selected === true;
  const metrics = chipRecipe.sizes[size];
  const presentation = chipRecipe.states[active ? (selectionTone === "brand" ? "selectedBrand" : "selected") : "idle"];
  const contentColor = resolveColorReference(presentation.content, theme.palette);
  const indicatorColor = resolveColorReference(chipRecipe.selectionIndicator.color, theme.palette);
  // On the solid plate a bare glyph takes the label's ink; at rest it keeps its own colour.
  const glyphInk = useMemo(() => active ? { color: contentColor, size: glyph.md } : null, [active, contentColor]);
  const role = selectionMode === "single" ? "radio" : selectionMode === "multiple" ? "checkbox" : "button";
  return (
    <PressableSurface
      ref={ref}
      press={resolvePressTarget(pressMotion, "control")}
      layoutStyle={layoutStyle}
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole={role}
      accessibilityState={selectable ? { checked: active, disabled } : { disabled }}
      {...webOnly(
        selectable
          ? webChoiceProps({
              kind: role === "radio" ? "radio" : "checkbox",
              checked: active,
              disabled,
              readOnly: false,
              // Chip's controlled handler needs the press event, so Space
              // re-enters the element's own DOM click path instead of calling
              // the handler with a synthesised one.
              onActivate: (element) => element.click(),
              ...(role === "radio" ? { tabIndex: active && !disabled ? 0 : -1 } : {}),
            })
          : { "aria-disabled": disabled },
      )}
      disabled={disabled}
      hitSlop={metrics.hitSlop}
      onPress={(event) => {
        if (selectionMode === "action") {
          (onPress as (event: GestureResponderEvent) => void)(event);
        } else {
          // Pressing the chosen chip of a single choice changes nothing.
          if (selectionMode === "multiple" || !active) haptics("selection");
          (onPress as (selected: boolean, event: GestureResponderEvent) => void)(
            !active,
            event,
          );
        }
      }}
      style={({ pressed }) => [
        {
          alignItems: "center",
          alignSelf: "flex-start",
          backgroundColor: resolveColorReference(presentation.background, theme.palette),
          borderColor: resolveColorReference(presentation.border, theme.palette),
          borderRadius: theme.tokens.radius[chipRecipe.radius],
          borderWidth: chipRecipe.borderWidth,
          direction: theme.environment.direction,
          flexDirection: "row",
          gap: metrics.gap,
          // A chip given a share of its row (`layoutStyle` flex) keeps its label in the middle, as `.hjm-chip` now does too;
          // the label's own `align` centres it only in the width of its words (유틸버스 물 마신 기록 「+150mL」, 2026-12-24).
          justifyContent: "center",
          // A floor, not a fixed height, as Button does for text content and as Web `.hjm-chip` already does
          // (min-block-size): the fixed 36 clipped the filter-trigger and suggested-query labels at accessibility-large
          // (utilverse 1.13.0 adoption, 2026-10-06). At 1x the label fits, so the chip is still 36.
          minHeight: visibleControlHeight(metrics.height, theme.environment.minimumVisualTarget),
          ...(railWidth === null ? {} : { maxWidth: railWidth }),
          opacity: disabled
            ? chipRecipe.states.disabledOpacity
            : pressed
              ? chipRecipe.states.pressedOpacity
              : 1,
          paddingHorizontal: metrics.paddingHorizontal,
          paddingVertical: metrics.paddingVertical,
        },
      ]}
    >
      <GlyphAppearanceContext.Provider value={glyphInk}><IconInkContext.Provider value={glyphInk?.color ?? null}>
      {leading ? <View accessible={false} style={leadingStyle}>{leading}</View> : null}
      {active ? (
        <View accessible={false} style={indicatorStyle}>
          {renderSelectionIndicator ? (
            renderSelectionIndicator({
              selected: active,
              color: indicatorColor,
              size: glyph[chipRecipe.selectionIndicator.glyph],
            })
          ) : (
            // Like Checkbox, the selection mark fits a fixed glyph slot; the chip label still scales.
            <LucideGlyph icon={Check} size={glyph[chipRecipe.selectionIndicator.glyph]} color={indicatorColor} />
          )}
        </View>
      ) : null}
      <Text
              fontRole="ui"
        align="center"
        {...(railWidth === null ? {} : { numberOfLines: 1 })}
        style={[
          {
            color: contentColor,
            // Shrink beside the leading glyph and selection mark so a long label wraps inside the chip (chip.md: labels
            // wrap). At its natural width the label plus the glyphs overran the chip (2026-10-23 flex audit).
            flexShrink: 1,
            fontWeight: active
              ? chipRecipe.label.selectedFontWeight
              : chipRecipe.label.fontWeight,
          },
        ]}
        variant={metrics.textVariant}
      >
        {label}
      </Text>
      {trailing ? <View accessible={false} style={trailingStyle}>{trailing}</View> : null}
      </IconInkContext.Provider></GlyphAppearanceContext.Provider>
    </PressableSurface>
  );
});
