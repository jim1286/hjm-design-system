import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { isWebRenderer, webOnly } from "./internal/web-a11y.js";
import { useContext, useImperativeHandle, useRef, useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, View, findNodeHandle } from "react-native";
import { PressableSurface } from "./internal/pressable-surface.js";
import { calendarRecipe as recipe, assertIsoCalendarMonth, validateCalendarDescriptor, readCalendarSelection, createMultiDateCalendarCells, resolveMultiDateCalendarMonths, resolveMultiDateCalendarOpeningMonth, resolveCalendarGridDescriptor, resolveCalendarVisibleRows, resolveCalendarFoldStep, } from "@hjmds/design-contracts/components/calendar";
import { dateRangeRecipe } from "@hjmds/design-contracts/components/date-range";
import { glyph } from "@hjmds/design-contracts/foundations";
import { warnUnreadValue } from "./internal/diagnostics.js";
import { CalendarPaintContext } from "./internal/calendar-paint.js";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { useControllableState } from "./internal/state.js";
import { minimumTargetStyle } from "./internal/styles.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/** Inline dates stay individually accessible; Native month paging uses explicit buttons. */
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function Calendar({ descriptor: given, composeAccessibleName, previousMonth, nextMonth, renderCellContent, isMarked, isPicked, size = "medium", fold, monthLabelVisibility = "visible", ref, layoutStyle }) {
    const descriptor = readCalendarSelection(given);
    if (descriptor !== given)
        warnUnreadValue("Calendar", given.selectedDate ?? given.defaultSelectedDate);
    validateCalendarDescriptor(descriptor);
    for (const action of [previousMonth, nextMonth]) {
        if (!action)
            continue;
        assertIsoCalendarMonth(action.month, "month action");
        if (!action.label.trim())
            throw new TypeError("Calendar month action label must not be empty");
    }
    const { colors, environment, palette, tokens } = useHjmNativeTheme();
    const paint = useContext(CalendarPaintContext);
    const [selected, setSelected] = useControllableState({
        ...(descriptor.selectedDate === undefined ? {} : { value: descriptor.selectedDate }),
        defaultValue: descriptor.defaultSelectedDate ?? null,
        ...(descriptor.onSelectionChange ? { onChange: descriptor.onSelectionChange } : {}),
    });
    const cells = resolveCalendarGridDescriptor(descriptor.grid, selected, { composeAccessibleName });
    if (fold && !fold.label.trim())
        throw new TypeError("Calendar fold label must not be empty");
    const visibleRows = resolveCalendarVisibleRows(cells, fold?.expanded ?? true);
    const targets = useRef(new Map());
    const pending = useRef(undefined);
    const [request, setRequest] = useState(0);
    useImperativeHandle(ref, () => ({ focusDate(date) { pending.current = date; setRequest((value) => value + 1); } }), []);
    const gridKey = descriptor.grid.cells.map((cell) => cell.date ?? "").join(",");
    useEffect(() => {
        if (!pending.current)
            return;
        const node = targets.current.get(pending.current);
        // RN Web refs are DOM nodes; the native accessibility bridge cannot focus them.
        if (node && isWebRenderer) {
            node.focus?.();
            pending.current = undefined;
            return;
        }
        const handle = node ? findNodeHandle(node) : null;
        if (handle != null) {
            AccessibilityInfo.setAccessibilityFocus(handle);
            pending.current = undefined;
        }
    }, [gridKey, request]);
    const diameter = recipe.sizes[size].cellDiameter;
    const indicatorDiameter = recipe.sizes[size].indicatorDiameter;
    const marker = recipe.day.marker;
    // The number is centred in the day circle; the dot hangs from its line box, or from the circle where that cannot hold it.
    const markerUnderNumber = (indicatorDiameter + tokens.typography[recipe.sizes[size].textVariant].lineHeight * environment.textScale) / 2 + marker.gap;
    // A circle smaller than the target sits in its middle; content under the date starts right below the circle instead.
    const indicatorTop = renderCellContent ? 0 : (diameter - indicatorDiameter) / 2;
    const markerInside = markerUnderNumber + marker.diameter + marker.clearance <= indicatorDiameter;
    const markerTop = markerInside ? markerUnderNumber : indicatorDiameter + marker.clearance;
    // Yoga distributes remaining space after minimum widths: omitting the minimum on
    // fillers collapses them and shifts partial weeks away from the weekday columns.
    const columnStyle = { flex: 1, minWidth: diameter };
    const nav = (action, reason) => action
        ? _jsx(PressableSurface, { press: "control", accessibilityRole: "button", accessibilityLabel: action.label, disabled: !descriptor.onFocusedMonthChange, accessibilityState: { disabled: !descriptor.onFocusedMonthChange }, onPress: () => descriptor.onFocusedMonthChange?.(action.month, reason), style: [minimumTargetStyle, { alignItems: "center", justifyContent: "center", opacity: descriptor.onFocusedMonthChange ? 1 : recipe.header.navButton.disabledOpacity }], children: _jsx(ChevronGlyph, { direction: reason === "previous" ? "start" : "end", size: glyph[recipe.sizes[size].glyph], color: resolveColorReference(recipe.header.navButton.color, palette) }) }) : _jsx(View, { accessible: false, style: minimumTargetStyle });
    return _jsxs(View, { style: [{ maxWidth: recipe.maxWidth, width: "100%" }, layoutStyle, { gap: recipe.header.gap, direction: environment.direction }], children: [monthLabelVisibility === "visible" || previousMonth || nextMonth ? _jsxs(View, { style: { flexDirection: "row", alignItems: "center", gap: recipe.header.gap }, children: [nav(previousMonth, "previous"), monthLabelVisibility === "visible" ? _jsx(Text, { accessibilityRole: "header", accessibilityLiveRegion: "polite", variant: recipe.header.monthLabel.textVariant, emphasis: "strong", align: "center", style: { flex: 1 }, children: descriptor.monthLabel })
                        : _jsx(View, { accessible: true, accessibilityLabel: descriptor.monthLabel, accessibilityLiveRegion: "polite", style: { flex: 1 } }), nav(nextMonth, "next")] }) : null, _jsx(ScrollView, { horizontal: true, contentContainerStyle: { flexGrow: 1 }, children: _jsxs(View, { style: { flex: 1, minWidth: diameter * 7 }, children: [_jsx(View, { accessible: false, style: { flexDirection: "row" }, children: descriptor.grid.weekdayLabels.map((label, index) => _jsx(Text, { accessible: false, align: "center", tone: "muted", variant: recipe.weekdayLabel.textVariant, style: columnStyle, children: label }, index)) }), visibleRows.map((row, index) => _jsx(View, { style: { flexDirection: "row", marginTop: renderCellContent && index > 0 ? recipe.day.contentRowGap : 0 }, children: cells.slice(row * 7, row * 7 + 7).map((cell, column) => "filler" in cell
                                ? _jsx(View, { accessible: false, style: { ...columnStyle, minHeight: diameter } }, `filler-${column}`)
                                : (() => {
                                    const range = paint?.(cell.date);
                                    const filled = range ? range.edge : cell.isSelected || Boolean(isPicked?.(cell.date));
                                    const cap = indicatorDiameter / 2;
                                    return _jsxs(Pressable, { ref: (node) => { if (node)
                                            targets.current.set(cell.date, node);
                                        else
                                            targets.current.delete(cell.date); }, accessibilityRole: "button", accessibilityLabel: cell.accessibleName, ...webOnly({ "aria-pressed": filled, "aria-disabled": !cell.selectable }), accessibilityState: { selected: filled, disabled: !cell.selectable }, onPress: () => { if (cell.selectable)
                                            setSelected(cell.date); }, style: { ...columnStyle, minHeight: diameter, alignItems: "center", justifyContent: "flex-start", paddingTop: indicatorTop, gap: recipe.day.contentGap,
                                            borderRadius: diameter / 2,
                                            opacity: !cell.selectable ? recipe.day.disabledOpacity : cell.outsideFocusedMonth ? recipe.day.outsideFocusedMonthOpacity : 1 }, children: [range && range.band !== "none" ? _jsx(View, { accessible: false, pointerEvents: "none", style: {
                                                    position: "absolute", top: indicatorTop, height: indicatorDiameter,
                                                    start: range.band === "toEnd" ? "50%" : 0, end: range.band === "toStart" ? "50%" : 0,
                                                    backgroundColor: resolveColorReference(dateRangeRecipe.band.background, palette),
                                                    // The band rounds off where a week row starts or ends, so a range across weeks reads as one run.
                                                    ...(column === 0 && range.band !== "toEnd" ? { borderTopStartRadius: cap, borderBottomStartRadius: cap } : {}),
                                                    ...(column === 6 && range.band !== "toStart" ? { borderTopEndRadius: cap, borderBottomEndRadius: cap } : {}),
                                                } }) : null, _jsxs(View, { accessible: false, style: { width: indicatorDiameter, minHeight: indicatorDiameter, alignItems: "center", justifyContent: "center", borderRadius: indicatorDiameter / 2, borderWidth: recipe.day.today.borderWidth, borderColor: cell.isToday && !filled ? resolveColorReference(recipe.day.today.border, palette) : "transparent", backgroundColor: filled ? colors.primary : "transparent" }, children: [_jsx(Text, { fontRole: "ui", accessible: false, variant: recipe.sizes[size].textVariant, align: "center", style: { color: filled ? colors.onPrimary : colors.textBody, fontVariant: ["tabular-nums"] }, children: Number(cell.date.slice(-2)) }), isMarked?.(cell.date) ? _jsx(View, { testID: "hjm-calendar-marker", pointerEvents: "none", style: { position: "absolute", top: markerTop - recipe.day.today.borderWidth, alignSelf: "center", width: marker.diameter, height: marker.diameter, borderRadius: marker.diameter / 2,
                                                            backgroundColor: resolveColorReference(filled && markerInside ? marker.selectedColor : marker.color, palette) } }) : null] }), renderCellContent ? _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { minHeight: tokens.typography.label.lineHeight * environment.textScale }, children: renderCellContent(cell) }) : null] }, cell.date);
                                })()) }, row))] }) }), fold ? _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: fold.label, accessibilityState: { expanded: fold.expanded }, ...webOnly({ "aria-expanded": fold.expanded }), onPress: () => fold.onExpandedChange(!fold.expanded), style: { alignSelf: "center", minWidth: recipe.fold.handle.touchTarget, minHeight: recipe.fold.handle.touchTarget, alignItems: "center", justifyContent: "center" }, children: _jsx(ChevronGlyph, { direction: fold.expanded ? "up" : "down", size: glyph[recipe.fold.handle.glyph], color: resolveColorReference(recipe.fold.handle.color, palette) }) }) : null] });
}
/**
 * ‹ month › for a folding Calendar that a host places in its own header line (2026-11-04 오늘야구 games screen keeps
 * it in the top bar). The arrows step a week while folded and a month while unfolded (`calendarFoldStep`).
 */
export function CalendarFoldHeader({ monthLabel, expanded, selectedDate, focusedMonth, labels, onSelectedDateChange, onFocusedMonthChange, bounds, weekStartsOn, layoutStyle }) {
    const { palette, environment } = useHjmNativeTheme();
    const target = (direction) => resolveCalendarFoldStep({ expanded, selectedDate, focusedMonth }, direction, { bounds, weekStartsOn });
    const step = (direction) => {
        const next = target(direction);
        if (!next)
            return;
        if ("selectedDate" in next)
            onSelectedDateChange(next.selectedDate);
        else
            onFocusedMonthChange(next.focusedMonth);
    };
    const arrow = (direction) => {
        const disabled = !target(direction);
        return _jsx(PressableSurface, { press: "control", accessibilityRole: "button", disabled: disabled, accessibilityState: { disabled }, accessibilityLabel: expanded ? direction < 0 ? labels.previousMonth : labels.nextMonth : direction < 0 ? labels.previousWeek : labels.nextWeek, onPress: () => step(direction), style: [minimumTargetStyle, { alignItems: "center", justifyContent: "center", opacity: disabled ? recipe.header.navButton.disabledOpacity : 1 }], children: _jsx(ChevronGlyph, { direction: direction < 0 ? "start" : "end", size: glyph[recipe.sizes.medium.glyph], color: resolveColorReference(recipe.header.navButton.color, palette) }) });
    };
    // The grid stops at maxWidth, so the header does too and its month stays over the grid's middle.
    return _jsxs(View, { style: [{ maxWidth: recipe.maxWidth, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: recipe.header.gap, direction: environment.direction }, layoutStyle], children: [arrow(-1), _jsx(Text, { accessibilityRole: "header", accessibilityLiveRegion: "polite", variant: recipe.header.monthLabel.textVariant, emphasis: "strong", align: "center", children: monthLabel }), arrow(1)] });
}
/**
 * A month on which several days are picked. It keeps its own month, disables the days out of range and always draws six
 * weeks, because hosts that built this from Calendar left past days on and let the page move under a second press.
 */
export function MultiDateCalendar({ selectedDates, onDateToggle, todayDate, minDate, maxDate, weekdayLabels, weekStartsOn = 0, monthLabel, monthNavigationLabels, composeAccessibleName, isMarked, size = "medium", layoutStyle }) {
    const bounds = { ...(minDate === undefined ? {} : { minDate }), ...(maxDate === undefined ? {} : { maxDate }) };
    const [month, setMonth] = useState(() => resolveMultiDateCalendarOpeningMonth({ selectedDates, todayDate, ...bounds }));
    const picked = new Set(selectedDates);
    const { previous, next } = resolveMultiDateCalendarMonths(month, bounds);
    return _jsx(Calendar, { descriptor: {
            grid: { cells: createMultiDateCalendarCells(month, { ...bounds, weekStartsOn }), weekdayLabels, todayDate },
            monthLabel: monthLabel(month),
            focusedMonth: month,
            onFocusedMonthChange: setMonth,
            selectedDate: null,
            onSelectionChange: (date) => { if (date !== null)
                onDateToggle(date, !picked.has(date)); },
        }, composeAccessibleName: (info) => composeAccessibleName({ ...info, isSelected: picked.has(info.date) }), isPicked: (date) => picked.has(date), ...(isMarked ? { isMarked } : {}), ...(previous ? { previousMonth: { month: previous, label: monthNavigationLabels.previous } } : {}), ...(next ? { nextMonth: { month: next, label: monthNavigationLabels.next } } : {}), size: size, ...(layoutStyle === undefined ? {} : { layoutStyle }) });
}
//# sourceMappingURL=calendar.js.map