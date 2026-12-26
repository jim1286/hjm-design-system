import { assertIsoCalendarDate, assertIsoCalendarMonth, shiftCalendarMonth, validateCalendarGridDescriptor, readCalendarSelection, resolveCalendarGridDescriptor, validateCalendarMonthNavigation, } from "./calendar.js";
import { fieldFrameContract, floatingSurfaceContract, focusIndicatorContract, formSupportContract } from "./component-contracts.js";
import { control, spacing } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";
function assertNonEmpty(value, field) {
    if (typeof value !== "string" || value.trim().length === 0) {
        throw new TypeError(`DatePicker ${field} must not be empty`);
    }
}
export function validateDatePickerSelection(selection) {
    const selected = selection.selectedDate ?? selection.defaultSelectedDate;
    if (selected != null)
        assertIsoCalendarDate(selected, "selectedDate");
}
export function validateDatePickerDescriptor(descriptor) {
    // A month-building grid is checked page by page in resolveDatePickerMonthPage.
    if (typeof descriptor.grid !== "function")
        validateCalendarGridDescriptor(descriptor.grid);
    assertNonEmpty(descriptor.placeholder, "placeholder");
    if (descriptor.displayValue !== null) {
        assertNonEmpty(descriptor.displayValue, "displayValue");
    }
    const label = descriptor.label ?? descriptor.accessibilityLabel;
    assertNonEmpty(label, "label or accessibilityLabel");
    validateDatePickerSelection(descriptor);
    validateCalendarMonthNavigation(descriptor);
}
/**
 * The descriptor a renderer draws. A selection that is not a date is no selection (`readCalendarDate`), and its text goes
 * with it: a formatter given that value returns nothing or "Invalid Date". A blank `displayValue` shows the placeholder.
 */
export function readDatePickerDescriptor(descriptor) {
    const read = readCalendarSelection(descriptor);
    const { displayValue } = read;
    return displayValue !== null && (read !== descriptor || !displayValue?.trim()) ? { ...read, displayValue: null } : read;
}
/** Trigger copy is the committed display value, or the placeholder when nothing is selected yet. */
export function resolveDatePickerTriggerText(descriptor) {
    if (descriptor.displayValue !== null)
        assertNonEmpty(descriptor.displayValue, "displayValue");
    assertNonEmpty(descriptor.placeholder, "placeholder");
    return descriptor.displayValue ?? descriptor.placeholder;
}
/**
 * DatePicker keeps the visible month itself when its grid builds any month and `focusedMonth` is not controlled. A
 * static page keeps the caller-paged contract (`focusedMonth` + `onFocusedMonthChange` + previous/next actions).
 */
export function isDatePickerMonthOwned(descriptor) {
    return typeof descriptor.grid === "function" && descriptor.focusedMonth === undefined;
}
/**
 * The month a picker shows as it opens: a controlled `focusedMonth`, else the committed date's month (a picker that
 * pages itself reopens where the value is, not where the last browse stopped), else `defaultFocusedMonth`.
 */
export function resolveDatePickerOpeningMonth(descriptor, selectedDate) {
    if (descriptor.focusedMonth !== undefined)
        return descriptor.focusedMonth;
    if (selectedDate !== null) {
        assertIsoCalendarDate(selectedDate, "selectedDate");
        return selectedDate.slice(0, 7);
    }
    return descriptor.defaultFocusedMonth;
}
function requireVisibleMonth(month) {
    if (month === undefined) {
        throw new TypeError("DatePicker needs focusedMonth, defaultFocusedMonth or a selected date to build a month page");
    }
    assertIsoCalendarMonth(month, "visible month");
    return month;
}
/** The page of `month`: the static grid as given, or the grid function's page for that month (validated either way). */
export function resolveDatePickerMonthGrid(grid, month) {
    const page = typeof grid === "function" ? grid(requireVisibleMonth(month)) : grid;
    validateCalendarGridDescriptor(page);
    return page;
}
/**
 * The page and heading a renderer draws for its visible month. A picker that pages itself must be able to name every
 * month, so it needs `monthLabel` as a function; its previous/next come from `resolveDatePickerMonthActions`, so the
 * caller's month actions would be a second, conflicting source.
 */
export function resolveDatePickerMonthPage(descriptor, options) {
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
function fillDatePickerWeeks(grid) {
    const missing = datePickerPageWeeks * 7 - grid.cells.length;
    return missing > 0 ? { ...grid, cells: [...grid.cells, ...Array.from({ length: missing }, () => ({}))] } : grid;
}
/**
 * Previous/next of a picker that pages itself. Without product names, each button is named by the month it opens,
 * through the product's own monthLabel ("2026년 11월"), so the buttons always have an accessible name and HJM assumes
 * no language. No button past the years a month key can name.
 */
export function resolveDatePickerMonthActions(month, monthLabel, labels) {
    if (labels !== undefined) {
        assertNonEmpty(labels.previous, "previous month label");
        assertNonEmpty(labels.next, "next month label");
    }
    const action = (delta) => {
        const target = shiftCalendarMonth(month, delta);
        if (target === undefined)
            return undefined;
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
export function resolveDatePickerGrid(descriptor, options) {
    validateDatePickerDescriptor(descriptor);
    const selectedDate = descriptor.selectedDate ?? descriptor.defaultSelectedDate ?? null;
    const grid = resolveDatePickerMonthGrid(descriptor.grid, resolveDatePickerOpeningMonth(descriptor, selectedDate));
    return resolveCalendarGridDescriptor(grid, selectedDate, options);
}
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
    ],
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
    leading: { color: semanticColors.content.secondary, icon: "calendar" },
    indicator: { color: semanticColors.content.secondary },
    clear: {
        diameter: control.buttonHeight.small,
        hitSlop: control.buttonHitSlop.small,
        glyph: "xs",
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
};
//# sourceMappingURL=date-picker.js.map