"use client";

import { iconRecipe } from "@hjmds/design-contracts/recipes";
import type { CSSProperties } from "react";
import { CalendarHeaderEndContext } from "./internal/calendar-header.js";
import { exitingProps, useOverlayMotion } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import {
  shiftCalendarDate,
  type CalendarMonthChangeReason,
  type ComposeCalendarAccessibleName,
  type ResolvedCalendarDateCell,
} from "@hjmds/design-contracts/components/calendar";
import {
  datePickerRecipe,
  readDatePickerDescriptor,
  isDatePickerMonthOwned,
  resolveDatePickerMonthActions,
  resolveDatePickerMonthPage,
  resolveDatePickerOpeningMonth,
  resolveDatePickerTriggerText,
  validateDatePickerDescriptor,
  type DatePickerDescriptor,
  type DatePickerMonthLabel,
  type DatePickerMonthNavigationLabels,
  type DatePickerOpenChangeReason,
  type DatePickerSize,
} from "@hjmds/design-contracts/components/date-picker";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { IconButton } from "./actions.js";
import { Calendar, type CalendarOverflow, type CalendarHandle } from "./calendar.js";
import { Icon } from "./supplemental-display.js";
import { classNames } from "./internal.js";
import { FieldInsideStack, fieldInsideClass } from "./internal/field-inside.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

const popoverViewportInset = 16;

export type DatePickerMonthAction = Readonly<{ month: string; label: string }>;

export type DatePickerProps<Content = unknown> = Readonly<{
  descriptor: DatePickerDescriptor<Content>;
  /** The visible month's heading, or a function of the "YYYY-MM" month (required when the grid builds any month). */
  monthLabel: DatePickerMonthLabel;
  composeAccessibleName: ComposeCalendarAccessibleName<Content>;
  /** Paging of a controlled `focusedMonth` or a static page. A month-building grid pages itself and rejects these. */
  previousMonth?: DatePickerMonthAction;
  nextMonth?: DatePickerMonthAction;
  /** Names of the paging buttons when the picker pages itself; by default each is named by the month it opens. */
  monthNavigationLabels?: DatePickerMonthNavigationLabels;
  clearLabel: string;
  /** `false` leaves the ✕ out of a field that always holds a date (default `true`). Choosing another day still changes it. */
  clearable?: boolean;
  closeLabel: string;
  size?: DatePickerSize;
  /** Marks the visible label with *, as the other fields do. The product decides and checks what a form needs. */
  required?: boolean;
  description?: ReactNode;
  error?: ReactNode;
  onNavigateBeyondGrid?: (detail: CalendarOverflow, focusDate: CalendarHandle["focusDate"]) => void;
  renderCellContent?: (cell: ResolvedCalendarDateCell<Content>) => ReactNode;
  className?: string;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

// Arrow keys past the page edge of a picker that pages itself land on the adjacent day or week in the next page.
const overflowDays = { "next-day": 1, "previous-day": -1, "next-week": 7, "previous-week": -7 } as const;

/** Single-date field with an anchored, focus-bearing calendar dialog. */
export function DatePicker<Content>({
  descriptor: given,
  monthLabel,
  composeAccessibleName,
  previousMonth,
  nextMonth,
  monthNavigationLabels,
  clearLabel,
  clearable = true,
  closeLabel,
  size = "medium",
  required = false,
  description,
  error,
  renderCellContent,
  onNavigateBeyondGrid,
  className,
  layoutStyle,
}: DatePickerProps<Content>) {
  const descriptor = readDatePickerDescriptor(given);
  validateDatePickerDescriptor(descriptor);
  const generatedId = useId().replaceAll(":", "");
  const dialogId = `hjm-date-picker-${generatedId}`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const controlledOpen = descriptor.open !== undefined;
  const [internalOpen, setInternalOpen] = useState(descriptor.defaultOpen ?? false);
  const open = controlledOpen ? descriptor.open === true : internalOpen;
  const controlledSelection = descriptor.selectedDate !== undefined;
  const [internalSelection, setInternalSelection] = useState(
    descriptor.defaultSelectedDate ?? null,
  );
  const selectedDate = controlledSelection ? descriptor.selectedDate ?? null : internalSelection;
  // A month-building grid without a controlled month: the picker keeps the visible month and reopens at the committed
  // date's month (2026-12-13; before, only a caller holding the month could page, so the uncontrolled branch was dead).
  const ownsMonth = isDatePickerMonthOwned(descriptor);
  const openingMonth = resolveDatePickerOpeningMonth(descriptor, selectedDate);
  const [ownedMonth, setOwnedMonth] = useState(openingMonth);
  const [pagedOpen, setPagedOpen] = useState(open);
  if (pagedOpen !== open) {
    setPagedOpen(open);
    if (open && ownsMonth) setOwnedMonth(openingMonth);
  }
  const visibleMonth = ownsMonth ? ownedMonth : openingMonth;
  const page = resolveDatePickerMonthPage(descriptor, {
    monthLabel, month: visibleMonth, hasMonthActions: previousMonth !== undefined || nextMonth !== undefined,
  });

  const closeReasonRef = useRef<DatePickerOpenChangeReason>("programmatic");
  const requestOpen = useCallback((next: boolean, reason: DatePickerOpenChangeReason) => {
    closeReasonRef.current = next ? "programmatic" : reason;
    if (!controlledOpen) setInternalOpen(next);
    descriptor.onOpenChange?.(next, reason);
  }, [controlledOpen, descriptor.onOpenChange]);
  useEffect(() => {
    if (open && (descriptor.disabled || descriptor.readOnly)) requestOpen(false, "programmatic");
  }, [descriptor.disabled, descriptor.readOnly, open, requestOpen]);
  const commit = (date: string | null, reason: "activate" | "clear") => {
    // A controlled open field can become read-only while its grid remains mounted.
    if (descriptor.disabled || descriptor.readOnly) return;
    if (!controlledSelection) setInternalSelection(date);
    descriptor.onSelectionChange?.(date, reason);
    requestOpen(false, reason === "activate" ? "selection" : "clear");
    // Clearing a closed field removes the focused clear button without an open transition.
    if (reason === "clear") triggerRef.current?.focus();
  };

  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode } = useOverlayMotion(open, { kind: "menu", reduced: theme?.environment.reducedMotion });
  const popoverRefs = useCallback((node: HTMLDivElement | null) => { dialogRef.current = node; setMotionNode(node); }, [setMotionNode]);
  // Each opening is a new calendar (it focuses the committed date as it mounts), also when it interrupts the exit.
  const opening = useRef({ open, count: 0 });
  if (opening.current.open !== open) opening.current = { open, count: opening.current.count + (open ? 1 : 0) };
  const wasOpenRef = useRef(open);
  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = open;
    if (!open) {
      // Outside/Tab dismissal keeps the user's new target; confirmation/Escape returns here.
      if (wasOpen && closeReasonRef.current !== "outside" && closeReasonRef.current !== "blur") triggerRef.current?.focus();
      return;
    }
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!dialogRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        requestOpen(false, "outside");
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
    };
  }, [open, requestOpen]);

  // Keep the popover inside the viewport (2026-09-30 audit WR-0930-3): shift inline, flip up
  // when short. Not portaled: Calendar autoFocus runs before a portal popup is measured.
  useLayoutEffect(() => {
    const popover = dialogRef.current;
    if (!open || !popover) return;
    const place = () => {
      const viewport = window.visualViewport;
      const left = (viewport?.offsetLeft ?? 0) + popoverViewportInset;
      const right = (viewport?.offsetLeft ?? 0) + (viewport?.width ?? document.documentElement.clientWidth) - popoverViewportInset;
      // Layout offset, not translate: mobile Chromium widened the page for a translated box.
      popover.style.insetInlineStart = "";
      popover.style.maxInlineSize = `${Math.max(0, right - left)}px`;
      const rect = popover.getBoundingClientRect();
      let shift = rect.right > right ? Math.floor(right - rect.right) : 0;
      if (rect.left + shift < left) shift = Math.ceil(left - rect.left);
      const logical = getComputedStyle(popover).direction === "rtl" ? -shift : shift;
      popover.style.insetInlineStart = shift === 0 ? "" : `${logical}px`;
      popover.style.insetBlockStart = "";
      popover.style.insetBlockEnd = "";
      popover.dataset.placement = "bottom";
      const box = popover.getBoundingClientRect();
      const bottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - popoverViewportInset;
      const anchor = popover.parentElement?.getBoundingClientRect();
      if (anchor && box.bottom > bottom && anchor.top - box.height - popoverViewportInset >= (viewport?.offsetTop ?? 0)) {
        popover.dataset.placement = "top";
        popover.style.insetBlockStart = "auto";
        popover.style.insetBlockEnd = "calc(100% + var(--hjm-space-xs))";
      }
    };
    place();
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
    };
  }, [open]);

  // The outer field owns selection; the shared grid receives only its resolved controlled value.
  const { defaultSelectedDate: _defaultSelectedDate, ...calendarDescriptor } = descriptor;
  // Paging the picker itself: Calendar gets the kept month as a controlled one, and the paging buttons come from it.
  const {
    focusedMonth: _focusedMonth, defaultFocusedMonth: _defaultFocusedMonth, onFocusedMonthChange: _onFocusedMonthChange,
    ...unpagedDescriptor
  } = calendarDescriptor;
  const pageTo = (month: string, reason: CalendarMonthChangeReason) => {
    setOwnedMonth(month);
    descriptor.onFocusedMonthChange?.(month, reason);
  };
  const owned = ownsMonth && visibleMonth !== undefined && typeof monthLabel === "function"
    ? { month: visibleMonth, label: monthLabel }
    : null;
  const pagedDescriptor = owned
    ? { ...unpagedDescriptor, focusedMonth: owned.month, onFocusedMonthChange: pageTo }
    : calendarDescriptor;
  const monthActions = owned
    ? resolveDatePickerMonthActions(owned.month, owned.label, monthNavigationLabels)
    : { ...(previousMonth ? { previousMonth } : {}), ...(nextMonth ? { nextMonth } : {}) };
  // A product handler still decides; without one, a picker that pages itself moves to the adjacent page and focuses there.
  const navigateBeyondGrid = onNavigateBeyondGrid ?? (owned
    ? (detail: CalendarOverflow, focusDate: CalendarHandle["focusDate"]) => {
        const days = detail.intent in overflowDays ? overflowDays[detail.intent as keyof typeof overflowDays] : undefined;
        const target = days === undefined ? undefined : shiftCalendarDate(detail.date, days);
        if (target === undefined) return;
        pageTo(target.slice(0, 7), detail.overflow === "before" ? "previous" : "next");
        focusDate(target);
      }
    : undefined);
  const calendarGrid = descriptor.disabled || descriptor.readOnly
    ? { ...page.grid, cells: page.grid.cells.map((cell) => cell.date ? { ...cell, disabled: true } : cell) }
    : page.grid;
  const label = descriptor.label ?? descriptor.accessibilityLabel;
  const triggerText = resolveDatePickerTriggerText(descriptor);
  const value = <span data-placeholder={descriptor.displayValue === null || undefined}>{triggerText}</span>;
  return (
    <div style={{ "--hjm-date-picker-glyph": `${iconRecipe.sizes[datePickerRecipe.sizes[size].glyph]}px`, ...layoutStyle } as CSSProperties} className={classNames("hjm-date-picker", className)} onBlur={(event) => {
      const field = event.currentTarget;
      // During a real press or Tab the next element is not `document.activeElement` yet, not even a microtask later.
      const next = event.relatedTarget;
      queueMicrotask(() => {
        if (open && dialogRef.current && !field.contains(next ?? document.activeElement)) requestOpen(false, "blur");
      });
    }} data-disabled={descriptor.disabled || undefined} data-invalid={descriptor.invalid || error !== undefined || undefined} data-size={size}>
      {/* While open, a press on something here that takes no focus (Safari: any button) leaves it inside the field; on the
          body it would read as leaving the calendar. */}
      <div className="hjm-date-picker__anchor" tabIndex={open ? -1 : undefined} onKeyDown={(event) => {
        if (!open || event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        requestOpen(false, "escape");
      }}>
        <button
          aria-controls={open ? dialogId : undefined}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={descriptor.accessibilityLabel ?? `${label}, ${triggerText}`}
          className={classNames("hjm-date-picker__trigger", descriptor.label !== undefined && fieldInsideClass)}
          disabled={descriptor.disabled}
          onClick={() => !descriptor.readOnly && requestOpen(!open, "trigger")}
          ref={triggerRef}
          type="button"
        >
          <Icon name="calendar" size={datePickerRecipe.sizes[size].glyph} />
          {descriptor.label === undefined ? value : <FieldInsideStack label={descriptor.label} required={required}>{value}</FieldInsideStack>}
        </button>
        {selectedDate === null || !clearable ? null : (
          <IconButton label={clearLabel} tone="ghost" className="hjm-date-picker__clear" disabled={descriptor.disabled || descriptor.readOnly} onClick={() => commit(null, "clear")}><Icon name="close" size={datePickerRecipe.sizes[size].glyph} /></IconButton>
        )}
        {visible ? (
          <div {...exitingProps(open)} aria-label={label} className="hjm-date-picker__popover" id={dialogId} ref={popoverRefs} role="dialog" tabIndex={-1}>
            <CalendarHeaderEndContext.Provider value={<IconButton label={closeLabel} tone="ghost" className="hjm-date-picker__calendar-close" onClick={() => requestOpen(false, "trigger")}><Icon name="close" /></IconButton>}>
            <Calendar key={opening.current.count} descriptor={{ ...pagedDescriptor, grid: calendarGrid, monthLabel: page.monthLabel, selectedDate, onSelectionChange: (date) => commit(date, "activate") }}
              composeAccessibleName={composeAccessibleName} size={size} autoFocus {...monthActions}
              {...(renderCellContent ? { renderCellContent } : {})} {...(navigateBeyondGrid ? { onNavigateBeyondGrid: navigateBeyondGrid } : {})} />
            </CalendarHeaderEndContext.Provider>
          </div>
        ) : null}
      </div>
      {description === undefined ? null : <span className="hjm-date-picker__description">{description}</span>}
      {error === undefined ? null : <span className="hjm-date-picker__error" role="alert">{error}</span>}
    </div>
  );
}
