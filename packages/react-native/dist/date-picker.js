import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import {} from "@hjmds/design-contracts/components/calendar";
import { datePickerRecipe, isDatePickerMonthOwned, resolveDatePickerMonthActions, resolveDatePickerMonthPage, resolveDatePickerOpeningMonth, resolveDatePickerTriggerText, validateDatePickerDescriptor, } from "@hjmds/design-contracts/components/date-picker";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { glyph } from "@hjmds/design-contracts/foundations";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, findNodeHandle, Pressable, View } from "react-native";
import { IconButton } from "./actions.js";
import { Calendar } from "./calendar.js";
import CalendarIcon from "lucide-react-native/icons/calendar";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Sheet } from "./overlays.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/** Native single-date trigger backed by the canonical Sheet overlay. */
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function DatePicker({ descriptor, monthLabel, composeAccessibleName, previousMonth, nextMonth, monthNavigationLabels, clearLabel, closeLabel, size = "medium", description, error, renderCellContent, safeAreaInsets, layoutStyle, }) {
    validateDatePickerDescriptor(descriptor);
    const { colors, environment, tokens } = useHjmNativeTheme();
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
    // Trigger height and inset use the shared datePickerRecipe instead of the old
    // divergent Web/Native dimensions (2026-10-06 alignment).
    return (_jsxs(View, { style: [{ gap: 6 }, layoutStyle], children: [descriptor.label === undefined ? null : _jsx(Text, { emphasis: "strong", variant: "label", style: descriptor.disabled ? { opacity: fieldRecipe.disabledOpacity } : undefined, children: descriptor.label }), _jsxs(View, { style: { alignItems: "center", direction: environment.direction, flexDirection: "row", opacity: descriptor.disabled ? fieldRecipe.disabledOpacity : 1 }, children: [_jsxs(Pressable, { accessibilityLabel: descriptor.accessibilityLabel ?? `${label}, ${triggerText}`, accessibilityRole: "button", accessibilityState: { disabled: descriptor.disabled || descriptor.readOnly, expanded: open }, disabled: descriptor.disabled || descriptor.readOnly, onPress: () => !descriptor.readOnly && requestOpen(!open, "trigger"), ref: returnFocusRef, style: ({ pressed }) => ({ alignItems: "center", backgroundColor: colors.bg, borderColor: descriptor.invalid || error ? colors.danger : colors.borderControl, borderRadius: tokens.radius[datePickerRecipe.frame.radius], borderWidth: datePickerRecipe.frame.borderWidth, flex: 1, flexDirection: "row", gap: 8, minHeight: datePickerRecipe.sizes[size].minHeight, opacity: pressed ? 0.72 : 1, paddingHorizontal: datePickerRecipe.sizes[size].paddingHorizontal }), children: [_jsx(LucideGlyph, { icon: CalendarIcon, size: glyph[datePickerRecipe.sizes[size].glyph], color: colors.textMuted }), _jsx(Text, { fontRole: "ui", style: { color: descriptor.displayValue === null ? colors.textMuted : colors.textBody }, children: triggerText })] }), selectedDate === null ? null : (_jsx(IconButton, { label: clearLabel, tone: "ghost", disabled: descriptor.disabled === true || descriptor.readOnly === true, onPress: () => commit(null, "clear"), children: _jsx(LucideGlyph, { icon: X, size: glyph.sm, color: colors.textMuted }) }))] }), description === undefined ? null : _jsx(Text, { tone: "muted", variant: "label", children: description }), error === undefined ? null : _jsx(Text, { accessibilityLiveRegion: "assertive", style: { color: colors.danger }, variant: "label", children: error }), _jsx(Sheet, { closeLabel: closeLabel, onOpenChange: (next) => { if (!next)
                    requestOpen(false, "outside"); }, open: open, returnFocusRef: returnFocusRef, ...(safeAreaInsets === undefined ? {} : { safeAreaInsets }), title: label, children: _jsx(Calendar, { descriptor: { ...pagedDescriptor, grid: calendarGrid, monthLabel: page.monthLabel, selectedDate, onSelectionChange: (date) => commit(date, "activate") }, composeAccessibleName: composeAccessibleName, size: size, ...monthActions, ...(renderCellContent ? { renderCellContent } : {}) }) })] }));
}
//# sourceMappingURL=date-picker.js.map