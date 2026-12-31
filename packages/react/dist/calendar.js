"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useContext, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { calendarRecipe as recipe, assertIsoCalendarMonth, validateCalendarDescriptor, readCalendarSelection, createMultiDateCalendarCells, resolveMultiDateCalendarMonths, resolveMultiDateCalendarOpeningMonth, shiftCalendarDate, resolveCalendarGridDescriptor, getCalendarNavigationIntent, getCalendarNavigationTarget, resolveCalendarVisibleRows, resolveCalendarFoldStep, } from "@hjmds/design-contracts/components/calendar";
import { breakpoint } from "@hjmds/design-contracts/foundations";
import { classNames, useControllableState } from "./internal.js";
import { CalendarHeaderEndContext } from "./internal/calendar-header.js";
import { CalendarPaintContext } from "./internal/calendar-paint.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Icon } from "./supplemental-display.js";
import { useOptionalHjmTheme } from "./provider.js";
/** Inline single-date grid shared with DatePicker; month data remains product-owned. */
export function Calendar({ descriptor: given, composeAccessibleName, previousMonth, nextMonth, onNavigateBeyondGrid, renderCellContent, isMarked, isPicked, size = "medium", fold, monthLabelVisibility = "visible", autoFocus = false, className, layoutStyle, ref }) {
    const descriptor = readCalendarSelection(given);
    validateCalendarDescriptor(descriptor);
    for (const action of [previousMonth, nextMonth]) {
        if (!action)
            continue;
        assertIsoCalendarMonth(action.month, "month action");
        if (!action.label.trim())
            throw new TypeError("Calendar month action label must not be empty");
    }
    const theme = useOptionalHjmTheme();
    const rangePaint = useContext(CalendarPaintContext);
    const headerEnd = useContext(CalendarHeaderEndContext);
    const [selected, setSelected] = useControllableState({
        ...(descriptor.selectedDate === undefined ? {} : { value: descriptor.selectedDate }),
        defaultValue: descriptor.defaultSelectedDate ?? null,
        ...(descriptor.onSelectionChange ? { onChange: descriptor.onSelectionChange } : {}),
    });
    const cells = resolveCalendarGridDescriptor(descriptor.grid, selected, { composeAccessibleName });
    if (fold && !fold.label.trim())
        throw new TypeError("Calendar fold label must not be empty");
    const visibleRows = resolveCalendarVisibleRows(cells, fold?.expanded ?? true);
    const gridId = `hjm-calendar-grid-${useId()}`;
    const dates = cells.filter((cell) => !("filler" in cell));
    const initial = dates.find((cell) => cell.isSelected) ?? dates.find((cell) => cell.isToday) ?? dates[0];
    const [focused, setFocused] = useState(initial?.date);
    const active = dates.some((cell) => cell.date === focused) ? focused : initial?.date;
    const root = useRef(null);
    const pending = useRef(undefined);
    const [request, setRequest] = useState(0);
    const focusDate = (date) => { pending.current = date; setFocused(date); setRequest((value) => value + 1); };
    useImperativeHandle(ref, () => ({ focusDate }), []);
    const gridKey = dates.map((cell) => cell.date).join(",");
    const mountedFocus = useRef(false);
    useEffect(() => {
        if (autoFocus && !mountedFocus.current && active)
            pending.current = active;
        mountedFocus.current = true;
        const date = pending.current;
        if (!date)
            return;
        // A requested adjacent date may arrive in a later render; retain it until that page exists.
        const button = Array.from(root.current?.querySelectorAll("[data-date]") ?? []).find((node) => node.dataset.date === date);
        if (button) {
            button.focus();
            setFocused(date);
            pending.current = undefined;
        }
    }, [gridKey, request, autoFocus, active]);
    const titleId = `hjm-calendar-${useId()}`;
    return _jsxs("div", { ref: root, className: classNames("hjm-calendar", className), "data-size": size, style: { "--hjm-calendar-max-width": `${recipe.maxWidth}px`, ...layoutStyle, "--hjm-calendar-cell-size": `${recipe.sizes[size].cellDiameter}px`,
            "--hjm-calendar-indicator-size": `${recipe.sizes[size].indicatorDiameter}px`,
            "--hjm-calendar-disabled-opacity": recipe.day.disabledOpacity,
            "--hjm-calendar-outside-opacity": recipe.day.outsideFocusedMonthOpacity, "--hjm-calendar-content-gap": `${recipe.day.contentGap}px`, "--hjm-calendar-content-row-gap": `${recipe.day.contentRowGap}px`,
            // The cap keeps a wide host scannable; a phone-width one is filled, or the grid ends short of the cards around it.
            "--hjm-calendar-fill-below": `${breakpoint.medium}px`,
            "--hjm-calendar-marker-size": `${recipe.day.marker.diameter}px`, "--hjm-calendar-marker-gap": `${recipe.day.marker.gap}px`, "--hjm-calendar-marker-clearance": `${recipe.day.marker.clearance}px`,
            "--hjm-calendar-marker-color": colorReferenceCss(recipe.day.marker.color), "--hjm-calendar-marker-selected": colorReferenceCss(recipe.day.marker.selectedColor),
        }, children: [_jsxs("div", { className: "hjm-calendar__header", "data-end": headerEnd ? true : undefined, children: [previousMonth ? _jsx("button", { type: "button", "aria-label": previousMonth.label, disabled: !descriptor.onFocusedMonthChange, onClick: () => descriptor.onFocusedMonthChange?.(previousMonth.month, "previous"), children: _jsx(Icon, { name: recipe.header.navIcon.previous, size: recipe.sizes[size].glyph, tone: "secondary", decorative: true }) }) : _jsx("span", {}), _jsx("strong", { id: titleId, "aria-live": "polite", "aria-atomic": "true", className: monthLabelVisibility === "hidden" ? "hjm-visually-hidden" : undefined, children: descriptor.monthLabel }), nextMonth ? _jsx("button", { type: "button", "aria-label": nextMonth.label, disabled: !descriptor.onFocusedMonthChange, onClick: () => descriptor.onFocusedMonthChange?.(nextMonth.month, "next"), children: _jsx(Icon, { name: recipe.header.navIcon.next, size: recipe.sizes[size].glyph, tone: "secondary", decorative: true }) }) : headerEnd ? null : _jsx("span", {}), headerEnd] }), _jsx("div", { className: "hjm-calendar__viewport", children: _jsxs("div", { role: "grid", id: gridId, "aria-labelledby": titleId, "aria-multiselectable": isPicked ? true : undefined, className: "hjm-calendar__grid", children: [_jsx("div", { role: "row", className: "hjm-calendar__week", children: descriptor.grid.weekdayLabels.map((label, index) => _jsx("span", { role: "columnheader", className: "hjm-calendar__weekday", children: label }, index)) }), visibleRows.map((row) => _jsx("div", { role: "row", className: "hjm-calendar__week", children: cells.slice(row * 7, row * 7 + 7).map((cell, column) => "filler" in cell
                                ? _jsx("span", { role: "gridcell", "aria-hidden": "true" }, `filler-${column}`)
                                : (() => {
                                    const range = rangePaint?.paint(cell.date);
                                    const filled = range ? range.edge : cell.isSelected || Boolean(isPicked?.(cell.date));
                                    return _jsxs("button", { type: "button", role: "gridcell", className: "hjm-calendar__day", "data-date": cell.date, "data-focus-date": cell.date === active || undefined, "data-today": cell.isToday || undefined, "data-selected": filled || undefined, "data-range-band": range && range.band !== "none" ? range.band : undefined, "data-disabled": !cell.selectable || undefined, "data-outside": cell.outsideFocusedMonth || undefined, "aria-label": cell.accessibleName, "aria-selected": filled, "aria-disabled": !cell.selectable || undefined, "aria-current": cell.isToday ? "date" : undefined, tabIndex: cell.date === active ? 0 : -1, onMouseEnter: rangePaint ? () => rangePaint.onDayHover(cell.date) : undefined, onFocus: () => setFocused(cell.date), onClick: () => {
                                            if (!cell.selectable)
                                                return;
                                            // Range completion and DatePicker confirmation still need activation
                                            // when the date already equals Calendar's single selected value.
                                            if (cell.date === selected)
                                                descriptor.onSelectionChange?.(cell.date);
                                            else
                                                setSelected(cell.date);
                                        }, onKeyDown: (event) => {
                                            if (event.altKey || event.ctrlKey || event.metaKey)
                                                return;
                                            const intent = getCalendarNavigationIntent(event.key, theme?.environment.direction ?? "ltr");
                                            if (!intent)
                                                return;
                                            event.preventDefault();
                                            const target = getCalendarNavigationTarget(descriptor.grid, cell.date, intent);
                                            if (target.date)
                                                focusDate(target.date);
                                            else if (target.overflow)
                                                onNavigateBeyondGrid?.({ date: cell.date, intent, overflow: target.overflow }, focusDate);
                                        }, children: [range && range.band !== "none" ? _jsx("span", { "aria-hidden": "true", className: "hjm-calendar__band" }) : null, _jsxs("span", { "aria-hidden": "true", className: "hjm-calendar__day-label", children: [Number(cell.date.slice(-2)), isMarked?.(cell.date) ? _jsx("span", { className: "hjm-calendar__marker" }) : null] }), renderCellContent ? _jsx("span", { "aria-hidden": "true", className: "hjm-calendar__content", children: renderCellContent(cell) }) : null] }, cell.date);
                                })()) }, row))] }) }), fold ? _jsx("button", { type: "button", className: "hjm-calendar__fold", "aria-label": fold.label, "aria-expanded": fold.expanded, "aria-controls": gridId, onClick: () => fold.onExpandedChange(!fold.expanded), children: _jsx(Icon, { name: fold.expanded ? recipe.fold.handle.icon.collapse : recipe.fold.handle.icon.expand, size: recipe.fold.handle.glyph, tone: "secondary", decorative: true }) }) : null] });
}
/** ‹ month › for a folding Calendar placed in a host header; a week per step folded, a month unfolded (same as Native). */
export function CalendarFoldHeader({ monthLabel, expanded, selectedDate, focusedMonth, labels, onSelectedDateChange, onFocusedMonthChange, bounds, weekStartsOn, className, layoutStyle }) {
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
    // aria-disabled, not disabled: the pressed arrow may reach the bounds, and a disabled button drops focus to body.
    // `step` ignores a press past the bounds.
    return _jsxs("div", { className: classNames("hjm-calendar__header hjm-calendar-fold-header", className), style: { "--hjm-calendar-max-width": `${recipe.maxWidth}px`, "--hjm-calendar-fill-below": `${breakpoint.medium}px`, ...layoutStyle }, children: [_jsx("button", { type: "button", "aria-label": expanded ? labels.previousMonth : labels.previousWeek, "aria-disabled": !target(-1) || undefined, onClick: () => step(-1), children: _jsx(Icon, { name: recipe.header.navIcon.previous, size: recipe.sizes.medium.glyph, tone: "secondary", decorative: true }) }), _jsx("strong", { "aria-live": "polite", "aria-atomic": "true", children: monthLabel }), _jsx("button", { type: "button", "aria-label": expanded ? labels.nextMonth : labels.nextWeek, "aria-disabled": !target(1) || undefined, onClick: () => step(1), children: _jsx(Icon, { name: recipe.header.navIcon.next, size: recipe.sizes.medium.glyph, tone: "secondary", decorative: true }) })] });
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
        }, composeAccessibleName: (info) => composeAccessibleName({ ...info, isSelected: picked.has(info.date) }), isPicked: (date) => picked.has(date), ...(isMarked ? { isMarked } : {}), ...(previous ? { previousMonth: { month: previous, label: monthNavigationLabels.previous } } : {}), ...(next ? { nextMonth: { month: next, label: monthNavigationLabels.next } } : {}), onNavigateBeyondGrid: ({ date, intent, overflow }, focusDate) => {
            const target = overflow === "before" ? previous : next;
            const days = intent === "next-day" ? 1 : intent === "previous-day" ? -1 : intent === "next-week" ? 7 : intent === "previous-week" ? -7 : 0;
            const day = shiftCalendarDate(date, days);
            if (target && day?.startsWith(target)) {
                setMonth(target);
                focusDate(day);
            }
        }, size: size, ...(layoutStyle === undefined ? {} : { layoutStyle }) });
}
//# sourceMappingURL=calendar.js.map