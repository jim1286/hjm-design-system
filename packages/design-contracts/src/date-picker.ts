import type { ColorReference } from "./color-references.js";
import type { BehaviorContract } from "./behaviors.js";
import {
  assertIsoCalendarDate,
  assertIsoCalendarMonth,
  shiftCalendarMonth,
  validateCalendarGridDescriptor,
  type CalendarGridDescriptor,
  type CalendarMonthNavigation,
  readCalendarSelection,
  type ComposeCalendarAccessibleName,
  type ResolvedCalendarGridCell,
  resolveCalendarGridDescriptor,
  validateCalendarMonthNavigation,
} from "./calendar.js";
import { fieldFrameContract, floatingSurfaceContract, focusIndicatorContract, formSupportContract } from "./component-contracts.js";
import { control, spacing, type GlyphSize, type TextVariant } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

function assertNonEmpty(value: string, field: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`DatePicker ${field} must not be empty`);
  }
}

/**
 * Mirrors `SelectLabel` by shape rather than importing it: Select's type
 * lives in `collection.ts` for Select/Combobox/Menu's shared collection
 * story, and DatePicker's date grid deliberately does not adopt that
 * collection contract (see docs/calendar.md). Repeating the small, obvious
 * "visible label or accessibility label" shape here keeps this module
 * self-sufficient while staying consistent with the rest of the system.
 */
export type DatePickerLabel =
  | Readonly<{ label: string; accessibilityLabel?: string }>
  | Readonly<{ label?: never; accessibilityLabel: string }>;

export type DatePickerOpenChangeReason =
  | "trigger"
  | "keyboard"
  | "selection"
  | "clear"
  | "escape"
  | "outside"
  | "blur"
  | "programmatic";

export type DatePickerOpenState =
  | Readonly<{
      open: boolean;
      defaultOpen?: never;
      onOpenChange(open: boolean, reason: DatePickerOpenChangeReason): void;
    }>
  | Readonly<{
      open?: never;
      defaultOpen?: boolean;
      onOpenChange?: (open: boolean, reason: DatePickerOpenChangeReason) => void;
    }>;

/**
 * A committed date closes the popover/sheet the same way Select's
 * `selection-requests-close-and-restores-trigger-focus` scenario works.
 * `clear` commits `null` without reopening — this is the field's only
 * "empty" affordance; there is no separate disallow-empty configuration
 * because an optional date field is the common case (unlike Select, which
 * more often names a required option).
 */
export type DatePickerSelection =
  | Readonly<{
      selectedDate: string | null;
      defaultSelectedDate?: never;
      onSelectionChange(date: string | null, reason: "activate" | "clear"): void;
    }>
  | Readonly<{
      selectedDate?: never;
      defaultSelectedDate?: string | null;
      onSelectionChange?: (date: string | null, reason: "activate" | "clear") => void;
    }>;

export function validateDatePickerSelection(selection: DatePickerSelection): void {
  const selected = selection.selectedDate ?? selection.defaultSelectedDate;
  if (selected != null) assertIsoCalendarDate(selected, "selectedDate");
}

/**
 * One month page, or a function that builds the page of any month (cells, weekday labels and today stay
 * product-owned either way). With a function and no controlled `focusedMonth`, DatePicker keeps the visible month
 * itself and always offers previous/next. 2026-12-13: the declared uncontrolled month (`defaultFocusedMonth`) had no
 * renderer behind it, because one static page cannot show another month, so a generated D-day mini-app that passed only
 * this month's page could never leave it.
 */
export type DatePickerGrid<Content = unknown> =
  | CalendarGridDescriptor<Content>
  | ((month: string) => CalendarGridDescriptor<Content>);

/** Product-formatted heading ("2026년 8월"), or a function of the visible "YYYY-MM" month; DatePicker never formats a date. */
export type DatePickerMonthLabel = string | ((month: string) => string);

/**
 * Field + grid + adaptive overlay. The grid itself is the exact
 * `CalendarGridDescriptor` from `calendar.ts` — Web renders it inside an
 * anchored popover, Native inside a Sheet (the `Select` adaptive split:
 * `adaptive: { web: "popover", native: "sheet" }`), but neither renderer
 * reinterprets the grid's cells, navigation, or accessible-name contract.
 */
export type DatePickerDescriptor<Content = unknown> = Readonly<{
  grid: DatePickerGrid<Content>;
  /** Product-formatted trigger copy for the committed date ("2026년 8월 19일"); DatePicker never formats a date itself. */
  displayValue: string | null;
  placeholder: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
}> &
  DatePickerLabel &
  DatePickerOpenState &
  DatePickerSelection &
  CalendarMonthNavigation;

export function validateDatePickerDescriptor<Content>(
  descriptor: DatePickerDescriptor<Content>,
): void {
  // A month-building grid is checked page by page in resolveDatePickerMonthPage.
  if (typeof descriptor.grid !== "function") validateCalendarGridDescriptor(descriptor.grid);
  assertNonEmpty(descriptor.placeholder, "placeholder");
  if (descriptor.displayValue !== null) {
    assertNonEmpty(descriptor.displayValue, "displayValue");
  }
  const label = descriptor.label ?? descriptor.accessibilityLabel;
  assertNonEmpty(label as string, "label or accessibilityLabel");
  validateDatePickerSelection(descriptor);
  validateCalendarMonthNavigation(descriptor);
}

/**
 * The descriptor a renderer draws. A selection that is not a date is no selection (`readCalendarDate`), and its text goes
 * with it: a formatter given that value returns nothing or "Invalid Date". A blank `displayValue` shows the placeholder.
 */
export function readDatePickerDescriptor<Content>(descriptor: DatePickerDescriptor<Content>): DatePickerDescriptor<Content> {
  const read = readCalendarSelection(descriptor);
  const { displayValue } = read;
  return displayValue !== null && (read !== descriptor || !displayValue?.trim()) ? { ...read, displayValue: null } : read;
}

/** Trigger copy is the committed display value, or the placeholder when nothing is selected yet. */
export function resolveDatePickerTriggerText(
  descriptor: Pick<DatePickerDescriptor, "displayValue" | "placeholder">,
): string {
  if (descriptor.displayValue !== null) assertNonEmpty(descriptor.displayValue, "displayValue");
  assertNonEmpty(descriptor.placeholder, "placeholder");
  return descriptor.displayValue ?? descriptor.placeholder;
}

/**
 * DatePicker keeps the visible month itself when its grid builds any month and `focusedMonth` is not controlled. A
 * static page keeps the caller-paged contract (`focusedMonth` + `onFocusedMonthChange` + previous/next actions).
 */
export function isDatePickerMonthOwned(
  descriptor: Pick<DatePickerDescriptor, "grid" | "focusedMonth">,
): boolean {
  return typeof descriptor.grid === "function" && descriptor.focusedMonth === undefined;
}

/**
 * The month a picker shows as it opens: a controlled `focusedMonth`, else the committed date's month (a picker that
 * pages itself reopens where the value is, not where the last browse stopped), else `defaultFocusedMonth`.
 */
export function resolveDatePickerOpeningMonth(
  descriptor: Pick<DatePickerDescriptor, "focusedMonth" | "defaultFocusedMonth">,
  selectedDate: string | null,
): string | undefined {
  if (descriptor.focusedMonth !== undefined) return descriptor.focusedMonth;
  if (selectedDate !== null) {
    assertIsoCalendarDate(selectedDate, "selectedDate");
    return selectedDate.slice(0, 7);
  }
  return descriptor.defaultFocusedMonth;
}

function requireVisibleMonth(month: string | undefined): string {
  if (month === undefined) {
    throw new TypeError("DatePicker needs focusedMonth, defaultFocusedMonth or a selected date to build a month page");
  }
  assertIsoCalendarMonth(month, "visible month");
  return month;
}

/** The page of `month`: the static grid as given, or the grid function's page for that month (validated either way). */
export function resolveDatePickerMonthGrid<Content>(
  grid: DatePickerGrid<Content>,
  month: string | undefined,
): CalendarGridDescriptor<Content> {
  const page = typeof grid === "function" ? grid(requireVisibleMonth(month)) : grid;
  validateCalendarGridDescriptor(page);
  return page;
}

/**
 * The page and heading a renderer draws for its visible month. A picker that pages itself must be able to name every
 * month, so it needs `monthLabel` as a function; its previous/next come from `resolveDatePickerMonthActions`, so the
 * caller's month actions would be a second, conflicting source.
 */
export function resolveDatePickerMonthPage<Content>(
  descriptor: Pick<DatePickerDescriptor<Content>, "grid" | "focusedMonth">,
  options: Readonly<{ monthLabel: DatePickerMonthLabel; month: string | undefined; hasMonthActions: boolean }>,
): Readonly<{ grid: CalendarGridDescriptor<Content>; monthLabel: string }> {
  if (isDatePickerMonthOwned(descriptor)) {
    if (typeof options.monthLabel !== "function") {
      throw new TypeError("A DatePicker that pages its own months needs monthLabel as a function of the month");
    }
    if (options.hasMonthActions) {
      throw new TypeError("previousMonth/nextMonth page a controlled focusedMonth; a month-building grid pages itself");
    }
  }
  const grid = resolveDatePickerMonthGrid(descriptor.grid, options.month);
  const monthLabel = typeof options.monthLabel === "function"
    ? options.monthLabel(requireVisibleMonth(options.month))
    : options.monthLabel;
  assertNonEmpty(monthLabel, "monthLabel");
  return { grid: fillDatePickerWeeks(grid), monthLabel };
}

/** Week rows of a picker page: the most any month spans. */
export const datePickerPageWeeks = 6;

/**
 * Pads a page to `datePickerPageWeeks` rows with blank fillers, as iOS's inline date picker keeps six rows. The picker's
 * sheet is as tall as its page, so a 5-week month and a 6-week one moved the sheet's top, and the month arrows with it,
 * under a finger paging months (2026-12-18 Utilverse QA round 17: 12월 → 1월 moved ‹ › 44pt). A longer page is kept.
 */
function fillDatePickerWeeks<Content>(grid: CalendarGridDescriptor<Content>): CalendarGridDescriptor<Content> {
  const missing = datePickerPageWeeks * 7 - grid.cells.length;
  return missing > 0 ? { ...grid, cells: [...grid.cells, ...Array.from({ length: missing }, () => ({}))] } : grid;
}

/** Optional names for the two paging buttons of a picker that pages itself ("이전 달"/"다음 달" from the product's copy). */
export type DatePickerMonthNavigationLabels = Readonly<{ previous: string; next: string }>;

/**
 * Previous/next of a picker that pages itself. Without product names, each button is named by the month it opens,
 * through the product's own monthLabel ("2026년 11월"), so the buttons always have an accessible name and HJM assumes
 * no language. No button past the years a month key can name.
 */
export function resolveDatePickerMonthActions(
  month: string,
  monthLabel: (month: string) => string,
  labels?: DatePickerMonthNavigationLabels,
): Readonly<{ previousMonth?: Readonly<{ month: string; label: string }>; nextMonth?: Readonly<{ month: string; label: string }> }> {
  if (labels !== undefined) {
    assertNonEmpty(labels.previous, "previous month label");
    assertNonEmpty(labels.next, "next month label");
  }
  const action = (delta: -1 | 1) => {
    const target = shiftCalendarMonth(month, delta);
    if (target === undefined) return undefined;
    const label = labels === undefined ? monthLabel(target) : delta < 0 ? labels.previous : labels.next;
    assertNonEmpty(label, delta < 0 ? "previous month label" : "next month label");
    return { month: target, label };
  };
  const previousMonth = action(-1);
  const nextMonth = action(1);
  return { ...(previousMonth ? { previousMonth } : {}), ...(nextMonth ? { nextMonth } : {}) };
}

/**
 * Resolves the popover/sheet content: the exact same cell shape, today/
 * selected marks, and accessible names Calendar renders inline. DatePicker
 * adds no per-cell semantics of its own — only the surrounding field/overlay
 * lifecycle is new. A month-building grid resolves the page it opens at.
 */
export function resolveDatePickerGrid<Content>(
  descriptor: DatePickerDescriptor<Content>,
  options: Readonly<{ composeAccessibleName: ComposeCalendarAccessibleName<Content> }>,
): readonly ResolvedCalendarGridCell<Content>[] {
  validateDatePickerDescriptor(descriptor);
  const selectedDate = descriptor.selectedDate ?? descriptor.defaultSelectedDate ?? null;
  const grid = resolveDatePickerMonthGrid(descriptor.grid, resolveDatePickerOpeningMonth(descriptor, selectedDate));
  return resolveCalendarGridDescriptor(grid, selectedDate, options);
}

export type DatePickerSize = "medium" | "large";

/**
 * Reuses `fieldFrameContract`/`formSupportContract` verbatim, exactly like
 * NumberField and Select each do independently — a second field frame would
 * drift the first time either one's border or height changes. `calendar`
 * anatomy is intentionally not re-declared here: the popover/sheet mounts
 * `calendarRecipe` unchanged, so this recipe only owns the field/trigger and
 * the overlay frame around it.
 */
export const datePickerRecipe = {
  slots: [
    "root",
    "label",
    "trigger",
    "leading",
    "value",
    "placeholder",
    "clear",
    "indicator",
    "description",
    "error",
    "popover",
  ] as const,
  defaults: { size: "medium" },
  adaptive: { web: "popover", native: "sheet" },
  frame: fieldFrameContract,
  sizes: {
    medium: {
      minHeight: fieldFrameContract.minHeight,
      paddingHorizontal: fieldFrameContract.paddingHorizontal,
      textVariant: "body",
      glyph: "sm",
    },
    large: {
      minHeight: control.buttonHeight.large,
      paddingHorizontal: spacing.lg,
      textVariant: "bodyLarge",
      glyph: "md",
    },
  },
  support: formSupportContract,
  value: {
    color: semanticColors.content.body,
    placeholderColor: semanticColors.content.secondary,
  },
  leading: { color: semanticColors.content.secondary, icon: "calendar" as const },
  indicator: { color: semanticColors.content.secondary },
  clear: {
    diameter: control.buttonHeight.small,
    hitSlop: control.buttonHitSlop.small,
    glyph: "xs" as const,
    color: semanticColors.content.secondary,
  },
  popover: {
    ...floatingSurfaceContract,
    minWidth: 300,
    maxWidth: 360,
    sideOffset: spacing.xs,
    collisionPadding: spacing.xs,
  },
  states: {
    focus: focusIndicatorContract,
    invalidBorder: semanticColors.border.danger,
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { size: DatePickerSize };
  adaptive: { web: "popover"; native: "sheet" };
  frame: typeof fieldFrameContract;
  sizes: Record<
    DatePickerSize,
    { minHeight: number; paddingHorizontal: number; textVariant: TextVariant; glyph: GlyphSize }
  >;
  support: typeof formSupportContract;
  value: { color: ColorReference; placeholderColor: ColorReference };
  leading: { color: ColorReference; icon: "calendar" };
  indicator: { color: ColorReference };
  clear: { diameter: number; hitSlop: number; glyph: GlyphSize; color: ColorReference };
  popover: typeof floatingSurfaceContract & {
    minWidth: number;
    maxWidth: number;
    sideOffset: number;
    collisionPadding: number;
  };
  states: { focus: typeof focusIndicatorContract; invalidBorder: ColorReference };
};

/**
 * Web mounts the grid as a real focus-bearing `dialog` (APG's Date Picker
 * Dialog pattern moves actual DOM focus through gridcells via roving
 * tabindex, unlike Select's `activeDescendant` listbox where focus stays on
 * the trigger). Native mounts the same grid inside a Sheet. Both close on a
 * committed selection or `clear` and restore trigger focus, matching
 * Select's own dismiss-and-restore scenario.
 */
export const datePickerBehavior = {
  controlled: [
    "selectedDate",
    "defaultSelectedDate",
    "onSelectionChange",
    "open",
    "defaultOpen",
    "onOpenChange",
  ],
  inputs: ["grid", "displayValue", "focusedMonth", "defaultFocusedMonth"],
  stateAxes: {
    availability: ["enabled", "disabled", "readOnly", "busy"],
    value: ["empty", "selected", "open"],
    validation: ["valid", "invalid"],
  },
  web: {
    roles: ["button", "dialog", "grid", "row", "gridcell"],
    keyboard: [
      "Tab",
      "Enter",
      "Space",
      "Escape",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Home",
      "End",
    ],
    focus: "roving",
    dismiss: ["selection", "escape", "outside", "blur"],
  },
  native: {
    roles: ["button", "dialog"],
    states: ["disabled", "expanded"],
    actions: ["activate", "dismiss"],
    dismiss: ["selection", "back", "outside"],
  },
  scenarios: [
    "visible-label-or-accessibility-label-names-trigger",
    "trigger-shows-the-product-formatted-display-value-or-placeholder",
    "popover-and-sheet-content-reuse-the-calendar-grid-contract-unchanged",
    "activating-an-enabled-date-commits-selection-and-closes",
    "disabled-dates-remain-focusable-but-never-commit-or-close",
    "clear-commits-null-and-closes-without-reopening",
    "escape-closes-without-commit-and-restores-trigger-focus",
    "outside-press-closes-without-commit",
    "controlled-owner-may-defer-a-selection-close-request",
    "changing-the-focused-month-never-changes-or-clears-the-selection",
    "a-month-building-grid-without-a-controlled-month-pages-itself-and-reopens-at-the-selected-month",
    "range-selection-is-not-part-of-the-contract",
  ],
} as const satisfies BehaviorContract;
