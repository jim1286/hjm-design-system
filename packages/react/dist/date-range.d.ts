import { type DateRangeLimit, type DateRangePresetLength, type DateRangeValue } from "@hjmds/design-contracts/components/date-range";
import type { CalendarDescriptor, ComposeCalendarAccessibleName } from "@hjmds/design-contracts/components/calendar";
import { type ReactNode } from "react";
import { type CalendarMonthAction } from "./calendar.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type DateRangeSummary = Readonly<{
    startLabel: string;
    endLabel: string;
    /** Shown in a field whose date is not chosen yet. */
    placeholder: string;
    formatDate: (date: string) => string;
}>;
/** Fold the grid behind `summary`, which becomes the toggle; presets stay visible. */
export type DateRangeCollapsible = Readonly<{
    /** Controlled open state. Without it the grid starts folded and folds again after a preset or a completing date. */
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
}>;
/** A shortcut such as "Last 7 days" or "1 month" that ends on the grid's `todayDate`. */
export type DateRangePresetOption = Readonly<{
    id: string;
    label: string;
    length: DateRangePresetLength;
}>;
type RangeCalendarDescriptor<T> = T extends unknown ? Omit<T, "selectedDate" | "defaultSelectedDate" | "onSelectionChange"> : never;
export type DateRangePickerProps<Content = unknown> = Readonly<{
    /** The same grid Calendar renders; the product still owns month data. */
    descriptor: RangeCalendarDescriptor<CalendarDescriptor<Content>>;
    composeAccessibleName: ComposeCalendarAccessibleName<Content>;
    value?: DateRangeValue;
    defaultValue?: DateRangeValue;
    onValueChange?: (value: DateRangeValue) => void;
    previousMonth?: CalendarMonthAction;
    nextMonth?: CalendarMonthAction;
    /** Localized suffixes appended to a day's name when it is a range edge. */
    rangeLabels: Readonly<{
        start: string;
        end: string;
        between: string;
    }>;
    /** Inclusive calendar span; one year by default, null removes the limit. */
    maxRange?: DateRangeLimit | null;
    renderCellContent?: (date: string) => ReactNode;
    /**
     * Start/end fields above the grid; the edge the next tap sets is marked (replaces a hint sentence). Pressing a field
     * chooses the edge the next date replaces, except with `collapsible`, where the whole summary is the toggle.
     */
    summary?: DateRangeSummary;
    /** Shortcut chips between the summary and the grid; each ends on `descriptor.grid.todayDate`. */
    presets?: readonly DateRangePresetOption[];
    /**
     * Fold the grid behind `summary` (required), which becomes a toggle button; presets stay visible. A preset or a date
     * that completes the range folds it again (`resolveDateRangeExpandedAfterSelection`).
     */
    collapsible?: DateRangeCollapsible;
    className?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function DateRangePicker<Content = unknown>({ descriptor, composeAccessibleName, value: controlledValue, defaultValue, onValueChange, previousMonth, nextMonth, rangeLabels, maxRange, renderCellContent, summary, presets, collapsible, className, layoutStyle, }: DateRangePickerProps<Content>): import("react").JSX.Element;
export {};
//# sourceMappingURL=date-range.d.ts.map