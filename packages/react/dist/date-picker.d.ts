import { type ComposeCalendarAccessibleName, type ResolvedCalendarDateCell } from "@hjmds/design-contracts/components/calendar";
import { type DatePickerDescriptor, type DatePickerMonthLabel, type DatePickerMonthNavigationLabels, type DatePickerSize } from "@hjmds/design-contracts/components/date-picker";
import { type ReactNode } from "react";
import { type CalendarOverflow, type CalendarHandle } from "./calendar.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type DatePickerMonthAction = Readonly<{
    month: string;
    label: string;
}>;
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
/** Single-date field with an anchored, focus-bearing calendar dialog. */
export declare function DatePicker<Content>({ descriptor: given, monthLabel, composeAccessibleName, previousMonth, nextMonth, monthNavigationLabels, clearLabel, clearable, closeLabel, size, required, description, error, renderCellContent, onNavigateBeyondGrid, className, layoutStyle, }: DatePickerProps<Content>): import("react").JSX.Element;
//# sourceMappingURL=date-picker.d.ts.map