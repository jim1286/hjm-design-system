import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { View } from "react-native";
import { resolveChoiceRow } from "@hjmds/design-contracts/choice-row";
import { glyph } from "@hjmds/design-contracts/foundations";
import { choiceRowRecipe, selectionGroupRecipe } from "@hjmds/design-contracts/recipes";
import { List, ListRow } from "./data-display.js";
import { Sheet } from "./overlays.js";
import { Stack, Text } from "./primitives.js";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";
const itemLeadingBox = {
    width: choiceRowRecipe.itemLeading.size,
    height: choiceRowRecipe.itemLeading.size,
    alignItems: choiceRowRecipe.itemLeading.align,
    justifyContent: choiceRowRecipe.itemLeading.align,
    overflow: "hidden",
};
export function ChoiceRow(props) {
    const { title, items, value, closeLabel, errorLabel, sheetTitle, sheetDescription, placeholder, leading, trailing, accessibilityHint, density, disabled = false, loading = false } = props;
    const { selected, valueLabel } = resolveChoiceRow({ title, items, value, ...(placeholder === undefined ? {} : { placeholder }) });
    if (!closeLabel.trim() || (errorLabel !== undefined && !errorLabel.trim()))
        throw new TypeError("ChoiceRow text must not be empty");
    if ((props.open === undefined) !== (props.onOpenChange === undefined))
        throw new TypeError("ChoiceRow open and onOpenChange go together");
    const { colors } = useHjmNativeTheme();
    const [ownOpen, setOwnOpen] = useState(false);
    const open = props.open ?? ownOpen;
    const setOpen = (next) => { if (props.open === undefined)
        setOwnOpen(next); props.onOpenChange?.(next); };
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);
    const choose = (next) => {
        if (pending)
            return;
        // Picking the row that is already checked confirms it, so the quick-pick sheet simply closes.
        if (next === value) {
            setOpen(false);
            return;
        }
        setFailed(false);
        const result = props.onValueChange(next);
        if (!result) {
            setOpen(false);
            return;
        }
        setPending(true);
        result.then(() => { setPending(false); setOpen(false); }, () => { setPending(false); setFailed(true); });
    };
    if (leading !== undefined && props.leadingIcon !== undefined)
        throw new TypeError("ChoiceRow takes leading or leadingIcon, not both");
    const rowLeading = props.leadingIcon === undefined ? leading ?? items.find((item) => item.value === selected?.value)?.leading : undefined;
    // Any picture puts every item in the recipe box (empty when missing) so the labels share one start line.
    const pictured = items.some((item) => item.leading != null);
    const sheetTitleText = sheetTitle ?? title;
    return _jsxs(_Fragment, { children: [_jsx(ListRow, { title: title, description: valueLabel, ...(rowLeading == null ? {} : { leading: rowLeading }), ...(props.leadingIcon === undefined ? {} : { leadingIcon: props.leadingIcon }), trailing: trailing === undefined ? _jsx(ChevronGlyph, { direction: "down", size: glyph.sm, color: colors.textMuted }) : trailing, ...(density === undefined ? {} : { density }), disabled: disabled, loading: loading, accessibilityState: { expanded: open }, ...(accessibilityHint === undefined ? {} : { accessibilityHint }), onPress: () => { setFailed(false); setOpen(true); } }), _jsx(Sheet, { open: open, onOpenChange: (next) => { if (!pending)
                    setOpen(next); }, title: sheetTitleText, closeLabel: closeLabel, busy: pending, 
                // Locale and region lists outgrow the screen; the header stays fixed while the choices scroll.
                scrollable: true, titleVisibility: "visible", ...(sheetDescription === undefined ? {} : { description: sheetDescription }), children: _jsxs(Stack, { gap: "sm", children: [_jsx(List, { label: sheetTitleText, appearance: "filled", children: items.map((item) => {
                                const chosen = item.value === value;
                                return _jsx(ListRow, { title: item.label, ...(item.description === undefined ? {} : { description: item.description }), ...(pictured ? { leading: _jsx(View, { testID: "hjm-choice-row-item-leading", style: itemLeadingBox, children: item.leading }) } : {}), selected: chosen, disabled: pending || item.disabled === true, onPress: () => choose(item.value) }, item.value);
                            }) }), failed && errorLabel !== undefined ? (_jsx(Text, { accessibilityLiveRegion: "assertive", accessibilityRole: "alert", tone: "danger", variant: selectionGroupRecipe.error.textVariant, children: errorLabel })) : null] }) })] });
}
//# sourceMappingURL=choice-row.js.map