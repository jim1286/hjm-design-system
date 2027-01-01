import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { clearsTagsInputDraft, removeTagAt, resolveTagsInputCommit, tagsInputRecipe, } from "@hjmds/design-contracts/components/tags-input";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { control, spacing, glyph } from "@hjmds/design-contracts/foundations";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Text } from "./primitives.js";
import { resolveActiveRowStyle } from "./internal/selection-treatment.js";
import { useHjmNativeTheme } from "./provider.js";
import { resolveNativeFontStyle, resolveNativeTextScaleProps } from "./internal/styles.js";
import X from "lucide-react-native/icons/x";
import { FieldLabel, FieldMessage, fieldCaretProps, singleLineEditorLineHeight, useFieldControlFrame } from "./internal/field-frame.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function TagsInput({ label, tags: controlledTags, defaultTags, onTagsChange, onReject, onDraftChange, policy, suggestions, suggestionsLabel, composeRemoveLabel, placeholder, description, disabled = false, layoutStyle, }) {
    const { colors, environment, palette, tokens, textScaling } = useHjmNativeTheme();
    const rtl = environment.direction === "rtl";
    const [internal, setInternal] = useState(defaultTags ?? []);
    const tags = controlledTags ?? internal;
    const [draft, setDraft] = useState("");
    const [focused, setFocused] = useState(false);
    const frame = useFieldControlFrame({ focused: focused && !disabled, minHeight: tagsInputRecipe.frame.minHeight, paddingHorizontal: tagsInputRecipe.frame.paddingHorizontal });
    const surface = resolveColorReference(tagsInputRecipe.tag.background, palette);
    const content = resolveColorReference(tagsInputRecipe.tag.color, palette);
    const { lineHeight, ...inputType } = tokens.typography[fieldRecipe.textVariant];
    const inputText = resolveNativeTextScaleProps(textScaling, [
        inputType,
        singleLineEditorLineHeight(lineHeight),
        resolveNativeFontStyle(tokens.fontFamily.ui),
        { flexGrow: 1, minWidth: 80, minHeight: tagsInputRecipe.tag.minHeight, paddingHorizontal: 0, paddingVertical: 0, color: content },
    ]);
    const setTags = (next) => {
        if (controlledTags === undefined)
            setInternal(next);
        onTagsChange?.(next);
    };
    const changeDraft = (next) => { setDraft(next); onDraftChange?.(next); };
    const commit = (value) => {
        const result = resolveTagsInputCommit(tags, value, policy ?? {});
        if (result.accepted)
            setTags([...tags, result.value]);
        else
            onReject?.(result);
        if (clearsTagsInputDraft(result))
            changeDraft("");
    };
    // A suggestion row is a touch target, not a tag chip: tag.minHeight (28) left
    // these rows under 44 (2026-10-06 follow-up). Both renderers use the target role.
    return (_jsxs(View, { style: [{ gap: tagsInputRecipe.frame.gap }, layoutStyle], children: [_jsx(FieldLabel, { ...(disabled ? { disabledOpacity: fieldRecipe.disabledOpacity } : {}), children: label }), _jsxs(View, { style: {
                    ...frame.style,
                    flexWrap: "wrap",
                    gap: tagsInputRecipe.frame.gap,
                    paddingVertical: tagsInputRecipe.frame.paddingVertical,
                    opacity: disabled ? fieldRecipe.disabledOpacity : 1,
                }, children: [tags.map((tag, index) => (_jsxs(View, { style: {
                            minHeight: tagsInputRecipe.tag.minHeight,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: tagsInputRecipe.tag.gap,
                            paddingStart: tagsInputRecipe.tag.paddingHorizontal,
                            borderRadius: 999,
                            borderWidth: tagsInputRecipe.tag.borderWidth,
                            borderColor: resolveColorReference(tagsInputRecipe.tag.border, palette),
                            backgroundColor: surface,
                        }, children: [_jsx(Text, { fontRole: "ui", style: { color: content, flexShrink: 1 }, children: tag }), _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: composeRemoveLabel(tag), disabled: disabled, hitSlop: {
                                    top: tagsInputRecipe.remove.outset.block,
                                    bottom: tagsInputRecipe.remove.outset.block,
                                    left: rtl ? tagsInputRecipe.remove.outset.end : tagsInputRecipe.remove.outset.start,
                                    right: rtl ? tagsInputRecipe.remove.outset.start : tagsInputRecipe.remove.outset.end,
                                }, style: {
                                    alignSelf: "stretch",
                                    justifyContent: "center",
                                    paddingStart: tagsInputRecipe.remove.paddingStart,
                                    paddingEnd: tagsInputRecipe.remove.paddingEnd,
                                }, onPress: () => setTags(removeTagAt(tags, index)), children: _jsx(LucideGlyph, { icon: X, size: glyph.xs, color: content }) })] }, `${tag}-${index}`))), _jsx(TextInput, { keyboardAppearance: environment.theme, accessibilityLabel: label, editable: !disabled, placeholder: placeholder, placeholderTextColor: resolveColorReference(tagsInputRecipe.input.placeholder, palette), value: draft, onChangeText: changeDraft, onFocus: () => setFocused(true), onBlur: () => setFocused(false), onSubmitEditing: () => commit(draft), submitBehavior: "submit", ...fieldCaretProps(colors), ...inputText }), frame.ring] }), suggestions !== undefined && suggestions.length > 0 && draft.trim().length > 0 ? (_jsx(View, { accessibilityLabel: suggestionsLabel, style: { gap: spacing.xxs }, children: suggestions.map((item) => (_jsx(Pressable, { accessibilityRole: "button", accessibilityState: { disabled: item.disabled === true }, disabled: item.disabled === true || disabled, onPress: () => commit(item.value ?? item.label), style: ({ pressed }) => ({ minHeight: control.minTouchTarget, justifyContent: "center", paddingHorizontal: spacing.xs, borderRadius: tokens.radius.sm, ...resolveActiveRowStyle(palette, pressed) }), children: _jsx(Text, { fontRole: "ui", style: { color: content }, children: item.label }) }, item.id))) })) : null, _jsx(FieldMessage, { ...(description === undefined ? {} : { supportText: description }) })] }));
}
//# sourceMappingURL=tags-input.js.map