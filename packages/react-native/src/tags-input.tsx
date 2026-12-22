import {
  clearsTagsInputDraft,
  removeTagAt,
  resolveTagsInputCommit,
  tagsInputRecipe,
  type TagsInputCommitResult,
  type TagsInputPolicy,
  type TagsInputSuggestion,
} from "@hjmds/design-contracts/components/tags-input";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { control, spacing, stroke, glyph } from "@hjmds/design-contracts/foundations";
import { fieldRecipe, resolveFieldFrameState } from "@hjmds/design-contracts/recipes/base";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Text } from "./primitives.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";
import { resolveNativeFontStyle, resolveNativeTextScaleProps } from "./internal/styles.js";
import X from "lucide-react-native/icons/x";
import { FieldLabel, FieldMessage, FieldStateRing, fieldCaretProps } from "./internal/field-frame.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";

export type TagsInputProps = Readonly<{
  label: string;
  tags?: readonly string[];
  defaultTags?: readonly string[];
  onTagsChange?: (tags: readonly string[]) => void;
  onReject?: (result: TagsInputCommitResult) => void;
  /** The text being typed; a product filtering `suggestions` needs it. */
  onDraftChange?: (draft: string) => void;
  policy?: TagsInputPolicy;
  /** Candidates for the current draft, already filtered by the product. */
  suggestions?: readonly TagsInputSuggestion[];
  suggestionsLabel?: string;
  /** Composes one tag's remove-control name from the tag text. */
  composeRemoveLabel: (tag: string) => string;
  placeholder?: string;
  description?: string;
  disabled?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;


// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function TagsInput({
  label,
  tags: controlledTags,
  defaultTags,
  onTagsChange,
  onReject,
  onDraftChange,
  policy,
  suggestions,
  suggestionsLabel,
  composeRemoveLabel,
  placeholder,
  description,
  disabled = false,
  layoutStyle,
}: TagsInputProps) {

  const { colors, environment, palette, tokens, textScaling } = useHjmNativeTheme();
  const rtl = environment.direction === "rtl";
  const [internal, setInternal] = useState<readonly string[]>(defaultTags ?? []);
  const tags = controlledTags ?? internal;
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const frameState = resolveFieldFrameState({ focused: focused && !disabled, invalid: false });
  const surface = resolveColorReference(tagsInputRecipe.tag.background, palette);
  const content = resolveColorReference(tagsInputRecipe.tag.color, palette);
  const inputText = resolveNativeTextScaleProps(textScaling, [
    tokens.typography[fieldRecipe.textVariant],
    resolveNativeFontStyle(tokens.fontFamily.ui),
    { flexGrow: 1, minWidth: 80, minHeight: tagsInputRecipe.tag.minHeight, paddingVertical: 0, color: content },
  ]);

  const setTags = (next: readonly string[]) => {
    if (controlledTags === undefined) setInternal(next);
    onTagsChange?.(next);
  };
  const changeDraft = (next: string) => { setDraft(next); onDraftChange?.(next); };
  const commit = (value: string) => {
    const result = resolveTagsInputCommit(tags, value, policy ?? {});
    if (result.accepted) setTags([...tags, result.value]);
    else onReject?.(result);
    if (clearsTagsInputDraft(result)) changeDraft("");
  };

  // A suggestion row is a touch target, not a tag chip: tag.minHeight (28) left
  // these rows under 44 (2026-10-06 follow-up). Both renderers use the target role.
  return (
    <View style={[{ gap: tagsInputRecipe.frame.gap }, layoutStyle]}>
      {/* fieldRecipe.disabledScope: label and frame fade by the field default (Web drew 0.6, this drew a
          literal 0.5 on the frame only until 2026-10-06); the description keeps full contrast. */}
      <FieldLabel {...(disabled ? { disabledOpacity: fieldRecipe.disabledOpacity } : {})}>{label}</FieldLabel>
      <View
        style={{
          backgroundColor: resolveColorReference(tagsInputRecipe.frame.background, palette),
          minHeight: tagsInputRecipe.frame.minHeight,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: tagsInputRecipe.frame.gap,
          paddingHorizontal: tagsInputRecipe.frame.paddingHorizontal,
          paddingVertical: tagsInputRecipe.frame.paddingVertical,
          borderWidth: stroke.default,
          borderColor: colors[frameState.border],
          borderRadius: tokens.radius.md,
          opacity: disabled ? fieldRecipe.disabledOpacity : 1,
        }}
      >
        {tags.map((tag, index) => (
          <View
            key={`${tag}-${index}`}
            style={{
              minHeight: tagsInputRecipe.tag.minHeight,
              flexDirection: "row",
              alignItems: "center",
              gap: tagsInputRecipe.tag.gap,
              paddingStart: tagsInputRecipe.tag.paddingHorizontal,
              borderRadius: 999,
              borderWidth: tagsInputRecipe.tag.borderWidth,
              borderColor: resolveColorReference(tagsInputRecipe.tag.border, palette),
              backgroundColor: surface,
            }}
          >
            {/* A long tag wraps inside the chip so its remove control stays in the frame. */}
            <Text fontRole="ui" style={{ color: content, flexShrink: 1 }}>{tag}</Text>
            {/* The target grows only into the gaps around the chip (recipe `remove.outset`): a
                uniform hitSlop covered the tag text and the neighbouring tags. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={composeRemoveLabel(tag)}
              disabled={disabled}
              hitSlop={{
                top: tagsInputRecipe.remove.outset.block,
                bottom: tagsInputRecipe.remove.outset.block,
                left: rtl ? tagsInputRecipe.remove.outset.end : tagsInputRecipe.remove.outset.start,
                right: rtl ? tagsInputRecipe.remove.outset.start : tagsInputRecipe.remove.outset.end,
              }}
              style={{
                alignSelf: "stretch",
                justifyContent: "center",
                paddingStart: tagsInputRecipe.remove.paddingStart,
                paddingEnd: tagsInputRecipe.remove.paddingEnd,
              }}
              onPress={() => setTags(removeTagAt(tags, index))}
            >
              <LucideGlyph icon={X} size={glyph.xs} color={content} />
            </Pressable>
          </View>
        ))}
        {/* There is no keyboard commit vocabulary here: the return key is the
            only reliable one on a phone, so Comma/Space/Blur stay Web-only.
            Return adds a tag and the next one follows, so keep the keyboard up.
            The single-line default ("blurAndSubmit") closed it after every tag
            (2026-09-30 audit). blurOnSubmit is deprecated in RN 0.81. */}
        <TextInput
          keyboardAppearance={environment.theme}
          accessibilityLabel={label}
          editable={!disabled}
          placeholder={placeholder}
          placeholderTextColor={resolveColorReference(tagsInputRecipe.input.placeholder, palette)}
          value={draft}
          onChangeText={changeDraft}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => commit(draft)}
          submitBehavior="submit"
          {...fieldCaretProps(colors)}
          {...inputText}
        />
        <FieldStateRing color={colors[frameState.border]} state={frameState} restWidth={stroke.default} radius={tokens.radius.md} offset={-stroke.default} />
      </View>
      {suggestions !== undefined && suggestions.length > 0 && draft.trim().length > 0 ? (
        <View accessibilityLabel={suggestionsLabel} style={{ gap: spacing.xxs }}>
          {suggestions.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ disabled: item.disabled === true }}
              disabled={item.disabled === true || disabled}
              onPress={() => commit(item.value ?? item.label)}
              style={{ minHeight: control.minTouchTarget, justifyContent: "center", paddingHorizontal: spacing.xs }}
            >
              <Text
              fontRole="ui" style={{ color: content }}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <FieldMessage {...(description === undefined ? {} : { supportText: description })} />
    </View>
  );
}
