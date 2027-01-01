import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import {} from "@hjmds/design-contracts/components/calendar";
import { datePickerRecipe, readDatePickerDescriptor, isDatePickerMonthOwned, resolveDatePickerMonthActions, resolveDatePickerMonthPage, resolveDatePickerOpeningMonth, resolveDatePickerTriggerText, validateDatePickerDescriptor, } from "@hjmds/design-contracts/components/date-picker";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { glyph, opacity as opacityToken, spacing } from "@hjmds/design-contracts/foundations";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, findNodeHandle, Pressable, View } from "react-native";
import { IconButton } from "./actions.js";
import { Calendar } from "./calendar.js";
import CalendarIcon from "lucide-react-native/icons/calendar";
import X from "lucide-react-native/icons/x";
import { warnUnreadValue } from "./internal/diagnostics.js";
import { fieldActionOverhang, FieldInsideColumn, FieldMessage, useFieldControlFrame } from "./internal/field-frame.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Sheet } from "./overlays.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/**
 * The date as it is drawn: a number stays with the Korean unit after it, day or month, which iOS otherwise breaks between
 * in a narrow field, as it may between any digit and Hangul. Told by the script: the renderer spells no Korean of its own.
 * U+2060 is only drawn; what a reader says has none.
 */
const unbrokenDate = (text) => text.replace(/(\d)(?=\p{Script=Hangul})/gu, "$1\u2060");
/**
 * The picker's sheet in DatePicker's own reasons, which Web uses too: its close button there also reports `trigger`.
 * A swipe has no Web counterpart and cancels like a press outside.
 */
function datePickerDismissReason(reason) {
    switch (reason) {
        case "back":
        case "escape":
            return "escape";
        case "outside":
        case "swipe":
            return "outside";
        case "close-action":
        case "trigger":
            return "trigger";
        case "programmatic":
            return "programmatic";
    }
}
/** Native single-date trigger backed by the canonical Sheet overlay. */
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function DatePicker({ descriptor: given, monthLabel, composeAccessibleName, previousMonth, nextMonth, monthNavigationLabels, clearLabel, clearable = true, closeLabel, size = "medium", required = false, description, error, renderCellContent, safeAreaInsets, layoutStyle, }) {
    const descriptor = readDatePickerDescriptor(given);
    const givenDate = given.selectedDate ?? given.defaultSelectedDate;
    if (givenDate != null && (descriptor.selectedDate ?? descriptor.defaultSelectedDate) == null)
        warnUnreadValue("DatePicker", givenDate);
    validateDatePickerDescriptor(descriptor);
    const { colors, environment } = useHjmNativeTheme();
    const controlledOpen = descriptor.open !== undefined;
    const [internalOpen, setInternalOpen] = useState(descriptor.defaultOpen ?? false);
    const open = controlledOpen ? descriptor.open === true : internalOpen;
    const controlledSelection = descriptor.selectedDate !== undefined;
    const [internalSelection, setInternalSelection] = useState(descriptor.defaultSelectedDate ?? null);
    const selectedDate = controlledSelection ? descriptor.selectedDate ?? null : internalSelection;
    const returnFocusRef = useRef(null);
    // A month-building grid without a controlled month: the picker keeps the visible month and reopens at the committed
    // date's month (2026-12-13; before, only a caller holding the month could page, so the uncontrolled branch was dead).
    const ownsMonth = isDatePickerMonthOwned(descriptor);
    const openingMonth = resolveDatePickerOpeningMonth(descriptor, selectedDate);
    const [ownedMonth, setOwnedMonth] = useState(openingMonth);
    const [pagedOpen, setPagedOpen] = useState(open);
    if (pagedOpen !== open) {
        setPagedOpen(open);
        if (open && ownsMonth)
            setOwnedMonth(openingMonth);
    }
    const visibleMonth = ownsMonth ? ownedMonth : openingMonth;
    const page = resolveDatePickerMonthPage(descriptor, {
        monthLabel, month: visibleMonth, hasMonthActions: previousMonth !== undefined || nextMonth !== undefined,
    });
    const requestOpen = useCallback((next, reason) => {
        if (!controlledOpen)
            setInternalOpen(next);
        descriptor.onOpenChange?.(next, reason);
    }, [controlledOpen, descriptor.onOpenChange]);
    useEffect(() => {
        // Locking an open field must dismiss its now-unavailable calendar actions.
        if (open && (descriptor.disabled || descriptor.readOnly))
            requestOpen(false, "programmatic");
    }, [descriptor.disabled, descriptor.readOnly, open, requestOpen]);
    const commit = (date, reason) => {
        // A controlled open field can become read-only while its grid remains mounted.
        if (descriptor.disabled || descriptor.readOnly)
            return;
        if (!controlledSelection)
            setInternalSelection(date);
        descriptor.onSelectionChange?.(date, reason);
        requestOpen(false, reason === "activate" ? "selection" : "clear");
        // No Sheet dismissal occurs when the already-closed field loses its clear action.
        if (reason === "clear" && !open && returnFocusRef.current) {
            const handle = findNodeHandle(returnFocusRef.current);
            if (typeof handle === "number")
                AccessibilityInfo.setAccessibilityFocus(handle);
        }
    };
    // The outer field owns selection; the shared grid receives only its resolved controlled value.
    const { defaultSelectedDate: _defaultSelectedDate, ...calendarDescriptor } = descriptor;
    // Paging the picker itself: Calendar gets the kept month as a controlled one, and the paging buttons come from it.
    const { focusedMonth: _focusedMonth, defaultFocusedMonth: _defaultFocusedMonth, onFocusedMonthChange: _onFocusedMonthChange, ...unpagedDescriptor } = calendarDescriptor;
    const owned = ownsMonth && visibleMonth !== undefined && typeof monthLabel === "function"
        ? { month: visibleMonth, label: monthLabel }
        : null;
    const pagedDescriptor = owned
        ? {
            ...unpagedDescriptor,
            focusedMonth: owned.month,
            onFocusedMonthChange: (month, reason) => {
                setOwnedMonth(month);
                descriptor.onFocusedMonthChange?.(month, reason);
            },
        }
        : calendarDescriptor;
    const monthActions = owned
        ? resolveDatePickerMonthActions(owned.month, owned.label, monthNavigationLabels)
        : { ...(previousMonth ? { previousMonth } : {}), ...(nextMonth ? { nextMonth } : {}) };
    const calendarGrid = descriptor.disabled || descriptor.readOnly
        ? { ...page.grid, cells: page.grid.cells.map((cell) => cell.date ? { ...cell, disabled: true } : cell) }
        : page.grid;
    const label = descriptor.label ?? descriptor.accessibilityLabel;
    const triggerText = resolveDatePickerTriggerText(descriptor);
    const frame = useFieldControlFrame({ invalid: Boolean(descriptor.invalid || error), minHeight: datePickerRecipe.sizes[size].minHeight, paddingHorizontal: datePickerRecipe.sizes[size].paddingHorizontal, inside: Boolean(descriptor.label) });
    const clearTarget = visibleControlHeight(iconButtonRecipe.sizes.medium.diameter, environment.minimumVisualTarget);
    /** From the inside of the frame's border to the clear button. */
    const clearEnd = frame.style.paddingHorizontal - fieldActionOverhang(clearTarget, glyph.sm);
    const triggerValue = _jsx(Text, { fontRole: "ui", variant: descriptor.label ? fieldRecipe.inside.textVariant : datePickerRecipe.sizes[size].textVariant, style: { ...(descriptor.label ? {} : { flex: 1, minWidth: 0 }), color: descriptor.displayValue === null ? colors.textMuted : colors.textBody }, children: unbrokenDate(triggerText) });
    // Trigger height and inset use the shared datePickerRecipe instead of the old
    // divergent Web/Native dimensions (2026-10-06 alignment).
    return (_jsxs(View, { style: [{ gap: fieldRecipe.label.gap }, layoutStyle], children: [_jsxs(View, { style: { alignItems: "center", direction: environment.direction, flexDirection: "row", opacity: descriptor.disabled ? fieldRecipe.disabledOpacity : 1 }, children: [_jsxs(Pressable, { accessibilityLabel: descriptor.accessibilityLabel ?? `${label}, ${triggerText}`, accessibilityRole: "button", accessibilityState: { disabled: descriptor.disabled || descriptor.readOnly, expanded: open }, disabled: descriptor.disabled || descriptor.readOnly, onPress: () => !descriptor.readOnly && requestOpen(!open, "trigger"), ref: returnFocusRef, style: ({ pressed }) => ({ ...frame.style, flex: 1, gap: spacing.xs, opacity: pressed ? opacityToken.pressed : 1,
                            // The clear button sits inside the frame, as Web, so picking a date never changes the frame's width.
                            ...(selectedDate === null || !clearable ? {} : { paddingEnd: clearEnd + clearTarget }) }), children: [_jsx(LucideGlyph, { icon: CalendarIcon, size: glyph[datePickerRecipe.sizes[size].glyph], color: colors.textMuted }), descriptor.label ? _jsx(FieldInsideColumn, { label: descriptor.label, color: frame.labelColor, required: required, children: triggerValue }) : triggerValue, frame.ring] }), selectedDate === null || !clearable ? null : (_jsx(View, { pointerEvents: "box-none", style: { bottom: 0, end: fieldRecipe.borderWidth + clearEnd, justifyContent: "center", position: "absolute", top: 0 }, children: _jsx(IconButton, { label: clearLabel, tone: "ghost", disabled: descriptor.disabled === true || descriptor.readOnly === true, onPress: () => commit(null, "clear"), children: _jsx(LucideGlyph, { icon: X, size: glyph.sm, color: colors.textMuted }) }) }))] }), _jsx(FieldMessage, { ...(error === undefined ? {} : { error }), ...(description === undefined ? {} : { supportText: description }) }), _jsx(Sheet, { closeLabel: closeLabel, onOpenChange: (next, detail) => { if (!next)
                    requestOpen(false, datePickerDismissReason(detail.reason)); }, open: open, returnFocusRef: returnFocusRef, ...(safeAreaInsets === undefined ? {} : { safeAreaInsets }), 
                // A month is taller than a landscape phone's sheet; without this its last weeks were cut (2026-12-23 B-02).
                scrollable: true, title: label, children: _jsx(Calendar, { descriptor: { ...pagedDescriptor, grid: calendarGrid, monthLabel: page.monthLabel, selectedDate, onSelectionChange: (date) => commit(date, "activate") }, composeAccessibleName: composeAccessibleName, size: size, ...monthActions, ...(renderCellContent ? { renderCellContent } : {}) }) })] }));
}
//# sourceMappingURL=date-picker.js.map