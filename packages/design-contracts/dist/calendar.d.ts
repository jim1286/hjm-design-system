import type { WebKeyboardKey } from "./behaviors.js";
import type { DesignSystemDirection } from "./design-system-provider.js";
/**
 * The descriptor accepts product-owned calendar keys. This only checks the
 * "YYYY-MM-DD" shape products already use as their KBO schedule date key.
 */
export declare function isIsoCalendarDate(value: string): boolean;
export declare function assertIsoCalendarDate(value: string, field: string): void;
/**
 * The date a picker draws for the value a product holds: a real civil date as it is, anything else ("", "2026-1-5",
 * "2026-02-31") as no selection. Stored data outlives the code that wrote it, and one bad key took the whole screen down
 * (2026-12-25, a Utilverse mini-app that kept "" for an unset date).
 */
export declare function readCalendarDate(value: string | null | undefined): string | null;
/** The same descriptor with its selection read by `readCalendarDate`; the given object when nothing changes. */
export declare function readCalendarSelection<Selection extends Readonly<{
    selectedDate?: string | null;
    defaultSelectedDate?: string | null;
}>>(selection: Selection): Selection;
export declare function isIsoCalendarMonth(value: string): boolean;
export declare function assertIsoCalendarMonth(value: string, field: string): void;
/**
 * One visible cell. A cell with no `date` is a pure filler that keeps the
 * seven-column alignment (a leading/trailing blank before day 1 or after the
 * month's last day) — it is never focusable, selectable, or announced.
 * `content` is an opaque product payload (Yajalal's per-day game count, a
 * dot, anything) the renderer's cell-content slot receives untouched; the
 * grid never inspects it.
 */
export type CalendarDateCellDescriptor<Content = unknown> = Readonly<{
    date?: string;
    /** The date exists but falls outside the month currently in focus (a leading/trailing day from an adjacent month). Still selectable unless `disabled`. */
    outsideFocusedMonth?: boolean;
    disabled?: boolean;
    content?: Content;
}>;
/** Civil Gregorian display cells only; business dates, time zones and the clock remain caller-owned. */
export declare function createCalendarMonthCells(month: string, { weekStartsOn, outsideMonth }?: Readonly<{
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    outsideMonth?: "adjacent" | "blank";
}>): readonly CalendarDateCellDescriptor[];
/**
 * The month `delta` months away ("2026-12", 1 → "2027-01"), or `undefined` past the four-digit years a "YYYY-MM" key can
 * name. A picker that pages months itself (DatePicker with a month-building grid) draws no button toward `undefined`.
 */
export declare function shiftCalendarMonth(month: string, delta: number): string | undefined;
/** The civil date `days` days away, or `undefined` past the four-digit years (same UTC day arithmetic as the month cells). */
export declare function shiftCalendarDate(date: string, days: number): string | undefined;
/** The days a calendar that picks several days lets people pick; a missing end is open. */
export type MultiDateCalendarBounds = Readonly<{
    minDate?: string;
    maxDate?: string;
}>;
/** Week rows of a page that several days are picked on: the most any month spans, so paging never moves what is below. */
export declare const multiDateCalendarPageWeeks = 6;
/** A `minDate` with fewer days than this left in its month opens the next month: on the 30th, two days are a poor page. */
export declare const multiDateCalendarOpeningDays = 7;
/** The month to open on: the first picked day still inside the bounds, else where picking starts. */
export declare function resolveMultiDateCalendarOpeningMonth({ selectedDates, todayDate, minDate, maxDate }: MultiDateCalendarBounds & Readonly<{
    selectedDates: readonly string[];
    todayDate: string;
}>): string;
/** One month of days to pick: days outside the bounds are disabled, days of other months are blank, always six weeks. */
export declare function createMultiDateCalendarCells(month: string, { minDate, maxDate, weekStartsOn }: MultiDateCalendarBounds & Readonly<{
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}>): readonly CalendarDateCellDescriptor[];
/** The months either side that still hold a day inside the bounds. */
export declare function resolveMultiDateCalendarMonths(month: string, { minDate, maxDate }: MultiDateCalendarBounds): Readonly<{
    previous?: string;
    next?: string;
}>;
export type CalendarWeekdayLabels = readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string
];
/**
 * Raw product data for one visible month page. Use createCalendarMonthCells
 * for a plain Gregorian page or supply a product-specific grid with content.
 * The renderer validates shape and resolves semantic state, without reading a clock.
 */
export type CalendarGridDescriptor<Content = unknown> = Readonly<{
    /** Row-major, seven columns per row (one per weekday), so length must be a positive multiple of seven. */
    cells: readonly CalendarDateCellDescriptor<Content>[];
    /** Localized short weekday labels in the same column order as `cells`, e.g. ["일","월","화","수","목","금","토"]. */
    weekdayLabels: CalendarWeekdayLabels;
    /** ISO date of "today" per the product's clock. The grid never calls `Date.now()` itself. */
    todayDate: string;
}>;
export declare function validateCalendarGridDescriptor<Content>(grid: CalendarGridDescriptor<Content>): void;
/**
 * A cursor's committed value and the one displayed month page are
 * independent controlled axes, mirroring `SelectSelection`/`SelectOpenState`
 * in spirit: paging the visible month never clears or moves the selection.
 */
export type CalendarMonthChangeReason = "previous" | "next" | "jump";
export type CalendarMonthNavigation = Readonly<{
    focusedMonth: string;
    defaultFocusedMonth?: never;
    onFocusedMonthChange(month: string, reason: CalendarMonthChangeReason): void;
}> | Readonly<{
    focusedMonth?: never;
    defaultFocusedMonth?: string;
    onFocusedMonthChange?: (month: string, reason: CalendarMonthChangeReason) => void;
}>;
export declare function validateCalendarMonthNavigation(navigation: CalendarMonthNavigation): void;
/**
 * Single committed date only. Range selection is deliberately excluded — no
 * Yajalal or BurnTok flow has measured demand for it (see docs/calendar.md).
 */
export type CalendarSelection = Readonly<{
    selectedDate: string | null;
    defaultSelectedDate?: never;
    onSelectionChange(date: string | null): void;
}> | Readonly<{
    selectedDate?: never;
    defaultSelectedDate?: string | null;
    onSelectionChange?: (date: string | null) => void;
}>;
export declare function validateCalendarSelection(selection: CalendarSelection): void;
export type CalendarDescriptor<Content = unknown> = Readonly<{
    grid: CalendarGridDescriptor<Content>;
    /** Product-formatted heading copy ("2026년 8월"); the grid never formats a date itself. */
    monthLabel: string;
}> & CalendarMonthNavigation & CalendarSelection;
export declare function validateCalendarDescriptor<Content>(descriptor: CalendarDescriptor<Content>): void;
export type CalendarAccessibleNameInfo<Content = unknown> = Readonly<{
    date: string;
    isToday: boolean;
    isSelected: boolean;
    disabled: boolean;
    content?: Content;
}>;
/**
 * "8월 19일 수요일, 경기 2개, 선택됨" is assembled by the product from its own
 * `content` payload and locale/grammar — the same reason Steps takes
 * `composeAccessibleName` instead of assembling copy itself.
 */
export type ComposeCalendarAccessibleName<Content = unknown> = (info: CalendarAccessibleNameInfo<Content>) => string;
export type ResolvedCalendarDateCell<Content = unknown> = CalendarDateCellDescriptor<Content> & Readonly<{
    date: string;
    /** 1-indexed. */
    row: number;
    /** 1-indexed, 1..7. */
    column: number;
    isToday: boolean;
    isSelected: boolean;
    /** `false` when disabled — the cell stays focusable (see `getCalendarNavigationTarget`) but must never commit or close on activate. */
    selectable: boolean;
    accessibleName: string;
}>;
export type ResolvedCalendarFillerCell = Readonly<{
    date?: never;
    row: number;
    column: number;
    filler: true;
}>;
export type ResolvedCalendarGridCell<Content = unknown> = ResolvedCalendarDateCell<Content> | ResolvedCalendarFillerCell;
/**
 * Resolves per-cell semantic state against a selection supplied separately
 * from the raw grid (mirroring `resolveSelectSelectedItem`'s separation of
 * source data from selection state) — the same grid page renders identically
 * whether it is hosted by Calendar or by DatePicker's popover/sheet.
 */
export declare function resolveCalendarGridDescriptor<Content>(grid: CalendarGridDescriptor<Content>, selectedDate: string | null, options: Readonly<{
    composeAccessibleName: ComposeCalendarAccessibleName<Content>;
}>): readonly ResolvedCalendarGridCell<Content>[];
/** Top-level entry point: validates the descriptor and resolves its grid page. */
export declare function resolveCalendarDescriptor<Content>(descriptor: CalendarDescriptor<Content>, options: Readonly<{
    composeAccessibleName: ComposeCalendarAccessibleName<Content>;
}>): readonly ResolvedCalendarGridCell<Content>[];
export type CalendarNavigationIntent = "next-day" | "previous-day" | "next-week" | "previous-week" | "first-of-week" | "last-of-week";
/**
 * ArrowLeft/Right flip under RTL, matching `getSelectionNavigationIntent`'s
 * `direction` parameter.
 */
export declare function getCalendarNavigationIntent(key: WebKeyboardKey, direction?: DesignSystemDirection): CalendarNavigationIntent | undefined;
export type CalendarNavigationResult = Readonly<{
    date: string;
    overflow?: never;
}> | Readonly<{
    date?: never;
    overflow: "before" | "after";
}>;
/**
 * Pure index arithmetic over the fixed seven-column page. Unlike
 * `getCollectionNavigationTarget`, this does NOT skip disabled dates —
 * per the WAI-ARIA date picker dialog pattern, arrow-key focus must land
 * predictably (down always moves exactly one row) even on a disabled date;
 * only the *activate* action is expected to no-op there. Moving past the
 * edge of this page returns an `overflow` signal instead of wrapping, since
 * HJM does not know the adjacent month's shape — the product pages the
 * month and refocuses the corresponding day.
 */
export declare function getCalendarNavigationTarget<Content>(grid: CalendarGridDescriptor<Content>, currentDate: string, intent: CalendarNavigationIntent): CalendarNavigationResult;
export type CalendarSize = "compact" | "medium" | "large";
/**
 * `today` and `selected` are visually independent (a non-selected today and
 * a selected past day must both read clearly) and neither is color-only:
 * today gets a persistent border, selected gets a filled background, and
 * both remain in `accessibleName`/`isToday`/`isSelected` for assistive tech.
 */
export declare const calendarRecipe: {
    readonly slots: readonly ["root", "header", "monthLabel", "previousMonth", "nextMonth", "weekdayRow", "weekdayLabel", "grid", "week", "day", "dayLabel", "content"];
    readonly defaults: {
        readonly size: "medium";
    };
    readonly maxWidth: number;
    readonly header: {
        readonly gap: 8;
        readonly monthLabel: {
            readonly textVariant: "title";
            readonly fontWeight: "500";
            readonly color: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
        };
        readonly navButton: {
            readonly diameter: 44;
            readonly color: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly disabledOpacity: 0.5;
        };
        readonly navIcon: {
            readonly previous: "chevronStart";
            readonly next: "chevronEnd";
        };
    };
    readonly weekdayLabel: {
        readonly textVariant: "label";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly sizes: {
        readonly compact: {
            readonly cellDiameter: 44;
            readonly indicatorDiameter: 28;
            readonly textVariant: "body";
            readonly glyph: "sm";
        };
        readonly medium: {
            readonly cellDiameter: 44;
            readonly indicatorDiameter: number;
            readonly textVariant: "body";
            readonly glyph: "sm";
        };
        readonly large: {
            readonly cellDiameter: 44;
            readonly indicatorDiameter: 44;
            readonly textVariant: "bodyLarge";
            readonly glyph: "md";
        };
    };
    readonly day: {
        readonly radius: "full";
        readonly contentGap: 4;
        readonly contentRowGap: 12;
        /**
         * Dot of a marked day (`isMarked`), `gap` under the number's line box (whose own leading already
         * leaves about 5 under the digits) and drawn over the date circle, so it belongs to the number and the row
         * keeps its height. Inside a selected circle it takes `selectedColor`; where the circle is
         * too small to hold it (compact) it sits below and keeps `color`. `clearance` is the least room between the dot and
         * the circle's edge, on either side: compact's 28 circle ended exactly where the dot did, so the dot counted as inside
         * and stuck to the rim of the selected day (2026-12-31 오늘야구 games screen).
         */
        readonly marker: {
            readonly diameter: 4;
            readonly gap: 0;
            readonly clearance: 2;
            readonly color: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly selectedColor: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
        readonly label: {
            readonly color: Readonly<{
                source: "theme";
                key: "textBody";
                alpha?: number;
            }>;
            readonly numericVariant: "tabular";
        };
        readonly outsideFocusedMonthOpacity: 0.72;
        readonly disabledOpacity: 0.5;
        readonly today: {
            readonly border: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly borderWidth: 1;
        };
        readonly selected: {
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
    };
    /**
     * Folded calendar (2026-11-04, 오늘야구 games screen): one week row with a handle under it that unfolds the month in
     * place. The handle is a chevron pointing where the grid will go (down folded, up unfolded): a plain grab bar did not
     * say it opens anything (same-day user request). It keeps the full touch target.
     */
    readonly fold: {
        readonly handle: {
            readonly icon: {
                readonly expand: "chevronDown";
                readonly collapse: "chevronUp";
            };
            readonly glyph: "md";
            readonly color: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly touchTarget: 44;
        };
    };
};
/** Folds the month to one week row and unfolds it again; both renderers render the same row. */
export type CalendarFold = Readonly<{
    expanded: boolean;
    onExpandedChange(expanded: boolean): void;
    /** Localized accessible name of the handle, such as 「달력 펼치기」/「달력 접기」. */
    label: string;
}>;
/**
 * The week rows a calendar shows: every row when unfolded, otherwise the row holding the selected date, then today,
 * then the first date of the grid (2026-11-04).
 */
export declare function resolveCalendarVisibleRows<Content>(cells: readonly ResolvedCalendarGridCell<Content>[], expanded: boolean): readonly number[];
/**
 * First and last date the calendar will draw, so a product loads exactly that (2026-11-04: 오늘야구 asked for a six-week
 * grid, past its range API's 31-day limit, and lost every game dot). Folded, that is one week, which may cross into the
 * adjacent month when its cells come from `createCalendarMonthCells(..., { outsideMonth: "adjacent" })`.
 */
export declare function calendarVisibleDateRange(cells: readonly CalendarDateCellDescriptor[], view: Readonly<{
    expanded: boolean;
    selectedDate?: string | null;
    todayDate?: string;
}>): Readonly<{
    from: string;
    to: string;
}> | null;
/**
 * The header arrows of a folding calendar move one week while folded (the selected date) and one month while unfolded
 * (the focused month), so the folded week never jumps a whole month (2026-11-04 오늘야구 games screen).
 */
export declare function calendarFoldStep(view: Readonly<{
    expanded: boolean;
    selectedDate: string;
    focusedMonth: string;
}>, direction: -1 | 1): Readonly<{
    selectedDate: string;
}> | Readonly<{
    focusedMonth: string;
}>;
/** First and last day a folding calendar may show; the shape `calendarVisibleDateRange` returns. */
export type CalendarBounds = Readonly<{
    from: string;
    to: string;
}>;
/**
 * `calendarFoldStep` inside `bounds`: `null` when the week (folded) or month (unfolded) it would show lies wholly past the
 * bound in that direction, so the header turns the arrow off (2026-12-23: 오늘야구's next arrow looked pressable on its last
 * day and did nothing). A week or month that only straddles a bound stays reachable, and the step lands on its nearest day
 * in bounds. A view already outside keeps the arrow that leads back. `weekStartsOn` matches `createCalendarMonthCells`.
 */
export declare function resolveCalendarFoldStep(view: Readonly<{
    expanded: boolean;
    selectedDate: string;
    focusedMonth: string;
}>, direction: -1 | 1, { bounds, weekStartsOn }?: Readonly<{
    bounds?: CalendarBounds | undefined;
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}>): ReturnType<typeof calendarFoldStep> | null;
/**
 * Calendar is `shared`, not `adaptive`: the grid is always visible inline
 * (no popup/Sheet choice to make). Web gets `grid` role + roving-tabindex
 * arrow keys; Native has no composite-widget equivalent, so each date is
 * simply an independently focusable/tappable element and month paging goes
 * through the always-present previous/next buttons on both platforms — same
 * result (the user reaches and picks a date), different path, matching the
 * `beta → stable(adaptive)` gate's standard even though this component
 * itself is not adaptive.
 */
export declare const calendarBehavior: {
    readonly controlled: readonly ["selectedDate", "defaultSelectedDate", "onSelectionChange", "focusedMonth", "defaultFocusedMonth", "onFocusedMonthChange"];
    readonly inputs: readonly ["grid", "monthLabel"];
    readonly stateAxes: {
        readonly availability: readonly ["enabled", "disabled"];
        readonly value: readonly ["selected"];
    };
    readonly web: {
        readonly roles: readonly ["grid", "row", "gridcell", "button"];
        readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
        readonly focus: "roving";
    };
    readonly native: {
        readonly roles: readonly ["button"];
        readonly states: readonly ["disabled", "selected"];
        readonly actions: readonly ["activate"];
    };
    readonly scenarios: readonly ["today-and-selected-are-independent-and-both-non-color-marked", "disabled-dates-remain-focusable-but-never-activate", "arrow-keys-move-by-day-and-week-inside-the-visible-month-page", "home-and-end-move-to-the-first-and-last-dated-cell-of-the-focused-row", "moving-past-the-visible-grid-edge-requests-a-month-change-instead-of-wrapping", "filler-cells-carry-no-accessible-name-and-are-hidden-from-assistive-tech", "every-dated-cell-accessible-name-is-composed-by-the-product", "changing-the-focused-month-never-changes-or-clears-the-selection", "range-selection-is-not-part-of-the-contract"];
};
//# sourceMappingURL=calendar.d.ts.map