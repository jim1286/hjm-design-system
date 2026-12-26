import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { dateRangeRecipe, emptyDateRange, defaultDateRangeLimit, isDateWithinRangeLimit, resolveDateRangeActiveEdge, resolveDateRangeCellPaint, resolveDateRangeCellState, resolveDateRangeEdgeSelection, resolveDateRangeExpandedAfterSelection, resolveDateRangePreset, resolveDateRangeSelection, validateDateRange, readDateRange, } from "@hjmds/design-contracts/components/date-range";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { glyph } from "@hjmds/design-contracts/foundations";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { Calendar } from "./calendar.js";
import { warnUnreadValue } from "./internal/diagnostics.js";
import { CalendarPaintContext } from "./internal/calendar-paint.js";
import { Chip } from "./inputs.js";
import { useControllableState } from "./internal/state.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
export function DateRangePicker({ descriptor, composeAccessibleName, value: controlledValue, defaultValue, onValueChange, previousMonth, nextMonth, rangeLabels, maxRange = defaultDateRangeLimit, renderCellContent, summary, presets, collapsible, }) {
    if (collapsible && !summary)
        throw new TypeError("DateRangePicker collapsible needs summary to act as its toggle");
    const [held, setValue] = useControllableState({
        ...(controlledValue === undefined ? {} : { value: controlledValue }),
        defaultValue: defaultValue ?? emptyDateRange,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const value = readDateRange(held);
    if (value !== held)
        warnUnreadValue("DateRangePicker", `${held.start} – ${held.end}`);
    const [expanded, setExpanded] = useControllableState({
        ...(collapsible?.expanded === undefined ? {} : { value: collapsible.expanded }),
        defaultValue: collapsible?.defaultExpanded ?? false,
        ...(collapsible?.onExpandedChange === undefined ? {} : { onChange: collapsible.onExpandedChange }),
    });
    const open = collapsible === undefined || expanded;
    // The field the user pressed; it holds for one date.
    const [chosenEdge, setChosenEdge] = useState(null);
    const select = (next, source) => {
        setChosenEdge(null);
        setValue(next);
        if (collapsible && !resolveDateRangeExpandedAfterSelection(next, source))
            setExpanded(false);
    };
    const { palette, tokens } = useHjmNativeTheme();
    const color = (reference) => resolveColorReference(reference, palette);
    const activeEdge = (value.start === null ? null : chosenEdge) ?? resolveDateRangeActiveEdge(value);
    const field = (edge) => {
        const date = value[edge];
        const label = edge === "start" ? summary.startLabel : summary.endLabel;
        const text = date === null ? summary.placeholder : summary.formatDate(date);
        const recipe = dateRangeRecipe.summary;
        const active = activeEdge === edge;
        const borderWidth = active ? recipe.field.activeBorderWidth : recipe.field.borderWidth;
        // The active outline is thicker; the padding gives back the difference so the text does not move when it changes sides.
        const grown = borderWidth - recipe.field.borderWidth;
        // With `collapsible` the summary row is one button already, so a field inside it stays a plain box.
        const Field = collapsible ? View : Pressable;
        return (_jsxs(Field, { ...(collapsible ? { accessible: false } : { accessibilityRole: "button", accessibilityLabel: `${label}, ${text}`,
                accessibilityState: { selected: active }, onPress: () => setChosenEdge(value.start === null ? null : edge) }), style: { flex: 1, minWidth: 0, gap: recipe.field.gap, paddingVertical: recipe.field.paddingVertical - grown,
                paddingHorizontal: recipe.field.paddingHorizontal - grown, borderRadius: tokens.radius[recipe.field.radius],
                borderWidth, borderColor: color(active ? recipe.field.activeBorder : recipe.field.border) }, children: [_jsx(Text, { accessible: false, variant: recipe.label.textVariant, style: { color: color(recipe.label.color) }, children: label }), _jsx(Text, { accessible: false, variant: recipe.value.textVariant, numberOfLines: 1, style: { color: color(date === null ? recipe.value.placeholderColor : recipe.value.color), fontVariant: ["tabular-nums"] }, children: text })] }, edge));
    };
    return (_jsxs(View, { style: { gap: dateRangeRecipe.gap }, children: [summary && collapsible ? (_jsxs(Pressable, { accessibilityRole: "button", accessibilityState: { expanded: open }, accessibilityLabel: [["start", summary.startLabel], ["end", summary.endLabel]].map(([edge, label]) => {
                    const date = value[edge];
                    return `${label}, ${date === null ? summary.placeholder : summary.formatDate(date)}`;
                }).join(", "), onPress: () => setExpanded(!open), style: { flexDirection: "row", alignItems: "center", gap: dateRangeRecipe.toggle.gap }, children: [_jsxs(View, { style: { flex: 1, flexDirection: "row", gap: dateRangeRecipe.summary.gap }, children: [field("start"), field("end")] }), _jsx(ChevronGlyph, { direction: open ? "up" : "down", size: glyph[dateRangeRecipe.toggle.glyph], color: color(dateRangeRecipe.summary.label.color) })] })) : summary ? _jsxs(View, { style: { flexDirection: "row", gap: dateRangeRecipe.summary.gap }, children: [field("start"), field("end")] }) : null, presets?.length ? (_jsx(View, { style: { flexDirection: "row", flexWrap: "wrap", gap: dateRangeRecipe.presets.gap }, children: presets.map((preset) => {
                    const range = resolveDateRangePreset(descriptor.grid.todayDate, preset.length);
                    return (_jsx(Chip, { label: preset.label, size: dateRangeRecipe.presets.chipSize, selectionMode: "single", selected: range.start === value.start && range.end === value.end, onPress: () => {
                            validateDateRange(range, maxRange);
                            select(range, "preset");
                            // A preset ends today; bring its end month into view like a jump, so the band is visible.
                            // The `all` preset is the empty range and has no month to show.
                            const month = range.end?.slice(0, 7);
                            if (month !== undefined && descriptor.focusedMonth !== month)
                                descriptor.onFocusedMonthChange?.(month, "jump");
                        } }, preset.id));
                }) })) : null, open ? _jsx(CalendarPaintContext.Provider, { value: (date) => resolveDateRangeCellPaint(value, date, null), children: _jsx(Calendar, { descriptor: {
                        ...descriptor,
                        // The range owns eligibility; Calendar keeps the same disabled-day interaction contract.
                        grid: { ...descriptor.grid, cells: descriptor.grid.cells.map(cell => cell.date === undefined ? cell :
                                { ...cell, disabled: cell.disabled === true || !isDateWithinRangeLimit(value, cell.date, maxRange) }) },
                        // Calendar keeps single selection; the two edges and the band are painted through the internal
                        // paint context, and each day's name carries the range position for assistive tech.
                        selectedDate: value.end ?? value.start,
                        onSelectionChange: (date) => { if (date !== null)
                            select(chosenEdge === null ? resolveDateRangeSelection(value, date, maxRange) : resolveDateRangeEdgeSelection(value, chosenEdge, date, maxRange), "date"); },
                    }, composeAccessibleName: (info) => {
                        const state = resolveDateRangeCellState(value, info.date, null);
                        const base = composeAccessibleName(info);
                        return state === "none" ? base : `${base}, ${rangeLabels[state]}`;
                    }, ...(previousMonth === undefined ? {} : { previousMonth }), ...(nextMonth === undefined ? {} : { nextMonth }), ...(renderCellContent === undefined ? {} : { renderCellContent: (cell) => renderCellContent(cell.date) }) }) }) : null] }));
}
//# sourceMappingURL=date-range.js.map