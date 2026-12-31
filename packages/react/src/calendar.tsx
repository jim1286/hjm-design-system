"use client";

import { useContext, useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import {
  calendarRecipe as recipe, assertIsoCalendarMonth, validateCalendarDescriptor, readCalendarSelection, createMultiDateCalendarCells, resolveMultiDateCalendarMonths,
  resolveMultiDateCalendarOpeningMonth, shiftCalendarDate, resolveCalendarGridDescriptor,
  getCalendarNavigationIntent, getCalendarNavigationTarget, resolveCalendarVisibleRows, resolveCalendarFoldStep,
  type CalendarBounds, type CalendarDescriptor, type CalendarFold, type CalendarSize, type CalendarWeekdayLabels, type CalendarNavigationIntent,
  type ComposeCalendarAccessibleName, type ResolvedCalendarDateCell,
} from "@hjmds/design-contracts/components/calendar";
import { breakpoint } from "@hjmds/design-contracts/foundations";
import { classNames, useControllableState } from "./internal.js";
import { CalendarHeaderEndContext } from "./internal/calendar-header.js";
import { CalendarPaintContext } from "./internal/calendar-paint.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Icon } from "./supplemental-display.js";
import { useOptionalHjmTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type CalendarMonthAction = Readonly<{ month: string; label: string }>;
export type CalendarHandle = Readonly<{ focusDate(date: string): void }>;
export type CalendarOverflow = Readonly<{ date: string; intent: CalendarNavigationIntent; overflow: "before" | "after" }>;
export type CalendarProps<Content = unknown> = Readonly<{
  descriptor: CalendarDescriptor<Content>;
  composeAccessibleName: ComposeCalendarAccessibleName<Content>;
  previousMonth?: CalendarMonthAction;
  nextMonth?: CalendarMonthAction;
  /** The product owns adjacent month/date arithmetic. Call focusDate after requesting its page. */
  onNavigateBeyondGrid?: (detail: CalendarOverflow, focusDate: CalendarHandle["focusDate"]) => void;
  renderCellContent?: (cell: ResolvedCalendarDateCell<Content>) => ReactNode;
  /**
   * Days with a record: a dot right under the number (calendarRecipe.day.marker). It takes no room in the row and is
   * hidden from assistive tech, so say it in `composeAccessibleName`.
   */
  isMarked?: (date: string) => boolean;
  /**
   * Several days at once (a duty roster's dates): each is filled like the selected day, so weeks keep one height. Give
   * `descriptor.selectedDate` null and toggle your own set in `onSelectionChange`, which then fires on every press.
   */
  isPicked?: (date: string) => boolean;
  size?: CalendarSize;
  /** Shows one week with a handle that unfolds the month in place (see `CalendarFold`). */
  fold?: CalendarFold;
  /** `hidden` keeps the month label as the grid's accessible name without drawing it (same contract as Native). */
  monthLabelVisibility?: "visible" | "hidden";
  autoFocus?: boolean;
  className?: string;
  ref?: Ref<CalendarHandle>;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Inline single-date grid shared with DatePicker; month data remains product-owned. */
export function Calendar<Content>({ descriptor: given, composeAccessibleName, previousMonth, nextMonth,
  onNavigateBeyondGrid, renderCellContent, isMarked, isPicked, size = "medium", fold, monthLabelVisibility = "visible", autoFocus = false, className, layoutStyle, ref }: CalendarProps<Content>) {
  const descriptor = readCalendarSelection(given);
  validateCalendarDescriptor(descriptor);
  for (const action of [previousMonth, nextMonth]) {
    if (!action) continue;
    assertIsoCalendarMonth(action.month, "month action");
    if (!action.label.trim()) throw new TypeError("Calendar month action label must not be empty");
  }
  const theme = useOptionalHjmTheme();
  const rangePaint = useContext(CalendarPaintContext);
  const headerEnd = useContext(CalendarHeaderEndContext);
  const [selected, setSelected] = useControllableState<string | null>({
    ...(descriptor.selectedDate === undefined ? {} : { value: descriptor.selectedDate }),
    defaultValue: descriptor.defaultSelectedDate ?? null,
    ...(descriptor.onSelectionChange ? { onChange: descriptor.onSelectionChange } : {}),
  });
  const cells = resolveCalendarGridDescriptor(descriptor.grid, selected, { composeAccessibleName });
  if (fold && !fold.label.trim()) throw new TypeError("Calendar fold label must not be empty");
  const visibleRows = resolveCalendarVisibleRows(cells, fold?.expanded ?? true);
  const gridId = `hjm-calendar-grid-${useId()}`;
  const dates = cells.filter((cell): cell is ResolvedCalendarDateCell<Content> => !("filler" in cell));
  const initial = dates.find((cell) => cell.isSelected) ?? dates.find((cell) => cell.isToday) ?? dates[0];
  const [focused, setFocused] = useState(initial?.date);
  const active = dates.some((cell) => cell.date === focused) ? focused : initial?.date;
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<string | undefined>(undefined);
  const [request, setRequest] = useState(0);
  const focusDate = (date: string) => { pending.current = date; setFocused(date); setRequest((value) => value + 1); };
  useImperativeHandle(ref, () => ({ focusDate }), []);
  const gridKey = dates.map((cell) => cell.date).join(",");
  const mountedFocus = useRef(false);
  useEffect(() => {
    if (autoFocus && !mountedFocus.current && active) pending.current = active;
    mountedFocus.current = true;
    const date = pending.current;
    if (!date) return;
    // A requested adjacent date may arrive in a later render; retain it until that page exists.
    const button = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-date]") ?? []).find((node) => node.dataset.date === date);
    if (button) { button.focus(); setFocused(date); pending.current = undefined; }
  }, [gridKey, request, autoFocus, active]);
  const titleId = `hjm-calendar-${useId()}`;
  return <div ref={root} className={classNames("hjm-calendar", className)} data-size={size}
    style={{ "--hjm-calendar-max-width": `${recipe.maxWidth}px`, ...layoutStyle, "--hjm-calendar-cell-size": `${recipe.sizes[size].cellDiameter}px`,
      "--hjm-calendar-indicator-size": `${recipe.sizes[size].indicatorDiameter}px`,
      "--hjm-calendar-disabled-opacity": recipe.day.disabledOpacity,
      "--hjm-calendar-outside-opacity": recipe.day.outsideFocusedMonthOpacity, "--hjm-calendar-content-gap": `${recipe.day.contentGap}px`, "--hjm-calendar-content-row-gap": `${recipe.day.contentRowGap}px`,
      // The cap keeps a wide host scannable; a phone-width one is filled, or the grid ends short of the cards around it.
      "--hjm-calendar-fill-below": `${breakpoint.medium}px`,
      "--hjm-calendar-marker-size": `${recipe.day.marker.diameter}px`, "--hjm-calendar-marker-gap": `${recipe.day.marker.gap}px`, "--hjm-calendar-marker-clearance": `${recipe.day.marker.clearance}px`,
      "--hjm-calendar-marker-color": colorReferenceCss(recipe.day.marker.color), "--hjm-calendar-marker-selected": colorReferenceCss(recipe.day.marker.selectedColor),
    } as CSSProperties}>
    <div className="hjm-calendar__header" data-end={headerEnd ? true : undefined}>
      {previousMonth ? <button type="button" aria-label={previousMonth.label} disabled={!descriptor.onFocusedMonthChange}
        onClick={() => descriptor.onFocusedMonthChange?.(previousMonth.month, "previous")}><Icon name={recipe.header.navIcon.previous} size={recipe.sizes[size].glyph} tone="secondary" decorative /></button> : <span />}
      <strong id={titleId} aria-live="polite" aria-atomic="true" className={monthLabelVisibility === "hidden" ? "hjm-visually-hidden" : undefined}>{descriptor.monthLabel}</strong>
      {nextMonth ? <button type="button" aria-label={nextMonth.label} disabled={!descriptor.onFocusedMonthChange}
        onClick={() => descriptor.onFocusedMonthChange?.(nextMonth.month, "next")}><Icon name={recipe.header.navIcon.next} size={recipe.sizes[size].glyph} tone="secondary" decorative /></button> : headerEnd ? null : <span />}
      {headerEnd}
    </div>
    <div className="hjm-calendar__viewport">
      <div role="grid" id={gridId} aria-labelledby={titleId} aria-multiselectable={isPicked ? true : undefined} className="hjm-calendar__grid">
        <div role="row" className="hjm-calendar__week">
          {descriptor.grid.weekdayLabels.map((label, index) => <span role="columnheader" className="hjm-calendar__weekday" key={index}>{label}</span>)}
        </div>
        {visibleRows.map((row) => <div role="row" className="hjm-calendar__week" key={row}>
          {cells.slice(row * 7, row * 7 + 7).map((cell, column) => "filler" in cell
            ? <span role="gridcell" aria-hidden="true" key={`filler-${column}`} />
            : (() => {
              const range = rangePaint?.paint(cell.date);
              const filled = range ? range.edge : cell.isSelected || Boolean(isPicked?.(cell.date));
              return <button type="button" role="gridcell" key={cell.date} className="hjm-calendar__day"
              data-date={cell.date} data-focus-date={cell.date === active || undefined}
              data-today={cell.isToday || undefined} data-selected={filled || undefined}
              data-range-band={range && range.band !== "none" ? range.band : undefined}
              data-disabled={!cell.selectable || undefined} data-outside={cell.outsideFocusedMonth || undefined}
              aria-label={cell.accessibleName} aria-selected={filled} aria-disabled={!cell.selectable || undefined}
              aria-current={cell.isToday ? "date" : undefined} tabIndex={cell.date === active ? 0 : -1}
              onMouseEnter={rangePaint ? () => rangePaint.onDayHover(cell.date) : undefined}
              onFocus={() => setFocused(cell.date)} onClick={() => {
                if (!cell.selectable) return;
                // Range completion and DatePicker confirmation still need activation
                // when the date already equals Calendar's single selected value.
                if (cell.date === selected) descriptor.onSelectionChange?.(cell.date);
                else setSelected(cell.date);
              }}
              onKeyDown={(event) => {
                if (event.altKey || event.ctrlKey || event.metaKey) return;
                const intent = getCalendarNavigationIntent(event.key as Parameters<typeof getCalendarNavigationIntent>[0], theme?.environment.direction ?? "ltr");
                if (!intent) return;
                event.preventDefault();
                const target = getCalendarNavigationTarget(descriptor.grid, cell.date, intent);
                if (target.date) focusDate(target.date);
                else if (target.overflow) onNavigateBeyondGrid?.({ date: cell.date, intent, overflow: target.overflow }, focusDate);
              }}>
              {range && range.band !== "none" ? <span aria-hidden="true" className="hjm-calendar__band" /> : null}
              <span aria-hidden="true" className="hjm-calendar__day-label">{Number(cell.date.slice(-2))}{isMarked?.(cell.date) ? <span className="hjm-calendar__marker" /> : null}</span>
              {renderCellContent ? <span aria-hidden="true" className="hjm-calendar__content">{renderCellContent(cell)}</span> : null}
            </button>;
            })())}
        </div>)}
      </div>
    </div>
    {fold ? <button type="button" className="hjm-calendar__fold" aria-label={fold.label} aria-expanded={fold.expanded} aria-controls={gridId}
      onClick={() => fold.onExpandedChange(!fold.expanded)}><Icon name={fold.expanded ? recipe.fold.handle.icon.collapse : recipe.fold.handle.icon.expand} size={recipe.fold.handle.glyph} tone="secondary" decorative /></button> : null}
  </div>;
}

export type CalendarFoldHeaderProps = Readonly<{
  monthLabel: string;
  expanded: boolean;
  selectedDate: string;
  focusedMonth: string;
  labels: Readonly<{ previousWeek: string; nextWeek: string; previousMonth: string; nextMonth: string }>;
  onSelectedDateChange(date: string): void;
  onFocusedMonthChange(month: string): void;
  /** Days the calendar may show. An arrow turns off when its step would show none of them; without it both stay on. */
  bounds?: CalendarBounds;
  /** First weekday of the grid's rows, as passed to `createCalendarMonthCells`; decides which week `bounds` cuts. @default 0 */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** ‹ month › for a folding Calendar placed in a host header; a week per step folded, a month unfolded (same as Native). */
export function CalendarFoldHeader({ monthLabel, expanded, selectedDate, focusedMonth, labels, onSelectedDateChange, onFocusedMonthChange, bounds, weekStartsOn, className, layoutStyle }: CalendarFoldHeaderProps) {
  const target = (direction: -1 | 1) =>
    resolveCalendarFoldStep({ expanded, selectedDate, focusedMonth }, direction, { bounds, weekStartsOn });
  const step = (direction: -1 | 1) => {
    const next = target(direction);
    if (!next) return;
    if ("selectedDate" in next) onSelectedDateChange(next.selectedDate); else onFocusedMonthChange(next.focusedMonth);
  };
  // aria-disabled, not disabled: the pressed arrow may reach the bounds, and a disabled button drops focus to body.
  // `step` ignores a press past the bounds.
  return <div className={classNames("hjm-calendar__header hjm-calendar-fold-header", className)}
    style={{ "--hjm-calendar-max-width": `${recipe.maxWidth}px`, "--hjm-calendar-fill-below": `${breakpoint.medium}px`, ...layoutStyle } as CSSProperties}>
    <button type="button" aria-label={expanded ? labels.previousMonth : labels.previousWeek} aria-disabled={!target(-1) || undefined} onClick={() => step(-1)}><Icon name={recipe.header.navIcon.previous} size={recipe.sizes.medium.glyph} tone="secondary" decorative /></button>
    <strong aria-live="polite" aria-atomic="true">{monthLabel}</strong>
    <button type="button" aria-label={expanded ? labels.nextMonth : labels.nextWeek} aria-disabled={!target(1) || undefined} onClick={() => step(1)}><Icon name={recipe.header.navIcon.next} size={recipe.sizes.medium.glyph} tone="secondary" decorative /></button>
  </div>;
}

export type MultiDateCalendarProps = Readonly<{
  /** The picked days, kept by the host. */
  selectedDates: readonly string[];
  /** A day was pressed: `picked` is what it becomes. */
  onDateToggle: (date: string, picked: boolean) => void;
  todayDate: string;
  /** Days before `minDate` or after `maxDate` cannot be picked, and months without a day to pick cannot be opened. */
  minDate?: string;
  maxDate?: string;
  weekdayLabels: CalendarWeekdayLabels;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Heading of a "YYYY-MM" month. */
  monthLabel: (month: string) => string;
  monthNavigationLabels: Readonly<{ previous: string; next: string }>;
  composeAccessibleName: ComposeCalendarAccessibleName;
  /** A dot under a day, such as one a friend picked. Pressing it still only toggles the host's own day. */
  isMarked?: (date: string) => boolean;
  size?: CalendarSize;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * A month on which several days are picked. It keeps its own month, disables the days out of range and always draws six
 * weeks, because hosts that built this from Calendar left past days on and let the page move under a second press.
 */
export function MultiDateCalendar({ selectedDates, onDateToggle, todayDate, minDate, maxDate, weekdayLabels, weekStartsOn = 0,
  monthLabel, monthNavigationLabels, composeAccessibleName, isMarked, size = "medium", layoutStyle }: MultiDateCalendarProps) {
  const bounds = { ...(minDate === undefined ? {} : { minDate }), ...(maxDate === undefined ? {} : { maxDate }) };
  const [month, setMonth] = useState(() => resolveMultiDateCalendarOpeningMonth({ selectedDates, todayDate, ...bounds }));
  const picked = new Set(selectedDates);
  const { previous, next } = resolveMultiDateCalendarMonths(month, bounds);
  return <Calendar
    descriptor={{
      grid: { cells: createMultiDateCalendarCells(month, { ...bounds, weekStartsOn }), weekdayLabels, todayDate },
      monthLabel: monthLabel(month),
      focusedMonth: month,
      onFocusedMonthChange: setMonth,
      selectedDate: null,
      onSelectionChange: (date) => { if (date !== null) onDateToggle(date, !picked.has(date)); },
    }}
    composeAccessibleName={(info) => composeAccessibleName({ ...info, isSelected: picked.has(info.date) })}
    isPicked={(date) => picked.has(date)}
    {...(isMarked ? { isMarked } : {})}
    {...(previous ? { previousMonth: { month: previous, label: monthNavigationLabels.previous } } : {})}
    {...(next ? { nextMonth: { month: next, label: monthNavigationLabels.next } } : {})}
    onNavigateBeyondGrid={({ date, intent, overflow }, focusDate) => {
      const target = overflow === "before" ? previous : next;
      const days = intent === "next-day" ? 1 : intent === "previous-day" ? -1 : intent === "next-week" ? 7 : intent === "previous-week" ? -7 : 0;
      const day = shiftCalendarDate(date, days);
      if (target && day?.startsWith(target)) { setMonth(target); focusDate(day); }
    }}
    size={size}
    {...(layoutStyle === undefined ? {} : { layoutStyle })}
  />;
}
