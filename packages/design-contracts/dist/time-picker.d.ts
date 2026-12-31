export type TimePickerPart = "period" | "hour" | "minute";
export type TimePickerPeriod = "am" | "pm";
/** `hour` is always 00-23. `period` only holds a half chosen before any hour; read it with `resolveTimePickerPart`. */
export type TimePickerDraft = Readonly<{
    hour: string | null;
    minute: string | null;
    period?: TimePickerPeriod;
}>;
/** Column name and the two words, in the product's language. */
export type TimePickerDayPeriod = Readonly<{
    label: string;
    am: string;
    pm: string;
}>;
export type TimePickerLabels = Readonly<{
    label: string;
    hour: string;
    minute: string;
    placeholder: string;
    confirm: string;
    cancel: string;
}>;
export type TimePickerOptions = Readonly<{
    value: string | null;
    onValueChange(value: string | null): void;
    labels: TimePickerLabels;
    /** Inline changes update the parent's draft; its enclosing form owns confirmation. */
    presentation?: "field" | "inline";
    /**
     * `wheel` turns and stops on a time; `list` is tapped. Default: `wheel` on iOS and Android, where a column of numbers
     * reads as one to turn, and `list` on the web, where a mouse clicks it. Both share one draft and confirmation.
     */
    selectionStyle?: "list" | "wheel";
    minuteStep?: number;
    /**
     * HH:mm an empty `field`'s wheel opens on, instead of the clock's time: a start set for another day opened on 18:45, and
     * turning only the hour saved 10:45 (2026-12-30). Never a value: nothing is sent before confirmation. A `list` and an
     * `inline` picker start empty and do not read it.
     */
    openAt?: string;
    /**
     * 12-hour reading: an 오전/오후 column before the hour, and hours 12, 1-11. Only what is shown and spoken changes; `value`
     * stays 24-hour HH:mm. The word comes before the time, the Korean, Japanese and Chinese order.
     */
    dayPeriod?: TimePickerDayPeriod;
    isTimeUnavailable?: (value: string) => boolean;
    disabled?: boolean;
    readOnly?: boolean;
    /** Marks the visible field label with *, as the other fields do. The product decides and checks what a form needs. */
    required?: boolean;
    description?: string;
    error?: string;
}>;
/**
 * The `ref` of a TimePicker on both renderers, for a form that confirms an `inline` wheel with its own button.
 * `settle()` waits until every column stands still and gives the time they stopped on, which `onValueChange` has already
 * received; a picker at rest answers at once. It gives null when there is nothing to confirm: no complete, available
 * time, a wheel touched again, the picker locked or removed while waiting, or another `settle()` already waiting, so a
 * second press never confirms twice.
 */
export type TimePickerHandle = Readonly<{
    settle(): Promise<string | null>;
}>;
export declare const timePickerRecipe: {
    /** The field trigger is the shared field frame: a time beside a date starts its text on the same inset. */
    readonly frame: {
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly focusBorder: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly radius: "md";
        readonly borderWidth: 1;
        readonly minHeight: 44;
        readonly paddingHorizontal: 16;
    };
    readonly rowHeight: 44;
    readonly visibleRows: 5;
    readonly gap: 12;
    readonly sectionGap: 16;
    readonly radius: "md";
    readonly readoutSize: 20;
    readonly readoutLineHeight: 28;
    readonly panelWidth: 360;
    readonly selectionStroke: 1;
    readonly defaults: {
        readonly presentation: "field";
        readonly selectionStyle: "list";
        readonly nativeSelectionStyle: "wheel";
        readonly minuteStep: 1;
    };
};
/** The time a picker draws for the value a product holds: anything but HH:mm ("", "9:30") is no time, as in `readCalendarDate`. */
export declare function readTimePickerValue(value: string | null | undefined): string | null;
export declare function validateTimePicker(options: TimePickerOptions): void;
/** Offset 0 centers the first row because both renderers add half a viewport of end padding. */
export declare function resolveTimePickerWheelIndex(items: readonly Readonly<{
    disabled: boolean;
}>[], offset: number): number | null;
/**
 * Where an iOS glide ends: React Native's own row snapping (RCTEnhancedScrollView, `snapToStart`/`snapToEnd` off) applied
 * to the target a released drag reports. That target can be read before or after the native snapping, and snapping it
 * again changes nothing, so the answer is the same either way.
 */
export declare function resolveTimePickerLanding(items: readonly Readonly<{
    disabled: boolean;
}>[], from: number, target: number, velocity: number): number;
/** Keyboard and native adjustable actions use the same available slots, without wrapping. */
export declare function moveTimePickerWheelIndex(items: readonly Readonly<{
    disabled: boolean;
}>[], from: number, direction: 1 | -1): number | null;
export declare function timePickerDraft(value: string | null): TimePickerDraft;
/** The columns, in reading order. */
export declare function timePickerParts(options: Pick<TimePickerOptions, "dayPeriod">): readonly TimePickerPart[];
/** What a column stands on. The half follows the hour; before any hour it is the one chosen, morning first. */
export declare function resolveTimePickerPart(draft: TimePickerDraft, part: TimePickerPart): string | null;
/**
 * The draft after a column chose a row; the same object when nothing changed. Under `dayPeriod` an hour keeps the half
 * the draft is on: an hour column still turning reports rows of the half it was last drawn with, and taking those as
 * they are turned the half back.
 */
export declare function selectTimePickerPart(draft: TimePickerDraft, part: TimePickerPart, value: string, options: Pick<TimePickerOptions, "dayPeriod">): TimePickerDraft;
/** A row as shown and read: 00 and 12 are both 12 under `dayPeriod`. */
export declare function timePickerRowText(part: TimePickerPart, value: string, options: Pick<TimePickerOptions, "dayPeriod">): string;
/** The whole time as shown and read: "14:30", or "오후 2:30". */
export declare function timePickerText(draft: TimePickerDraft, options: Pick<TimePickerOptions, "dayPeriod">): string;
export declare function resolveTimePickerValue(draft: TimePickerDraft, options: Pick<TimePickerOptions, "minuteStep" | "isTimeUnavailable">): string | null;
/**
 * The time an empty field's wheel opens on. A wheel always shows some row in its centre, so the session starts on a real
 * time instead of framing one that is not chosen: `now` (or the product's `openAt`) on the minute grid, else the next available time, else the last
 * one before it. Null when no time is available. The product still receives nothing until confirmation.
 */
export declare function resolveTimePickerStart(now: string, options: Pick<TimePickerOptions, "minuteStep" | "isTimeUnavailable">): string | null;
/** The row a wheel rests on. A value off the minute grid rests on the row before it, and an empty column on the first. */
export declare function resolveTimePickerRestIndex(items: readonly Readonly<{
    value: string;
}>[], value: string | null): number;
export declare function timePickerItems(part: TimePickerPart, draft: TimePickerDraft, options: Pick<TimePickerOptions, "minuteStep" | "isTimeUnavailable" | "dayPeriod">): {
    value: string;
    disabled: boolean;
}[];
/**
 * Which columns are turning, and the one confirmation waiting for them. A confirmation waits for the wheel instead of
 * reading a row on the way: script runs a row or two behind the glide on screen, so any row taken mid-turn is not the
 * one the person sees (2026-12-23 Choose Window departure sheet saved 1-2 minutes off).
 */
export declare function createTimePickerMotion(): {
    isTurning: (part: TimePickerPart) => boolean;
    turn(part: TimePickerPart): void;
    rest(part: TimePickerPart): void;
    cancel(): void;
    /** Answers in the same call when nothing turns. */
    settle(done: (settled: boolean) => void): void;
};
export type TimePickerMotion = ReturnType<typeof createTimePickerMotion>;
/** A stop within a point of its row: Android reports whole pixels, so a row can read a fraction off. */
export declare function isTimePickerRow(offset: number, index: number): boolean;
export declare const timePickerBehavior: {
    readonly controlled: readonly ["value", "onValueChange"];
    readonly inputs: readonly ["labels", "minuteStep", "dayPeriod", "isTimeUnavailable", "presentation", "selectionStyle"];
    readonly stateAxes: {
        readonly availability: readonly ["enabled", "disabled", "readOnly"];
        readonly value: readonly ["empty", "partial", "selected"];
        readonly interaction: readonly ["closed", "editing"];
    };
    readonly web: {
        readonly roles: readonly ["button", "dialog", "listbox", "option"];
        readonly keyboard: readonly ["Tab", "Enter", "Space", "Escape", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];
        readonly focus: "roving";
        readonly dismiss: readonly ["action", "escape", "outside", "blur"];
    };
    readonly native: {
        readonly roles: readonly ["button", "dialog", "radio", "adjustable"];
        readonly states: readonly ["disabled", "expanded", "checked"];
        readonly actions: readonly ["activate", "dismiss", "increment", "decrement"];
        readonly dismiss: readonly ["action", "back", "outside"];
    };
    readonly scenarios: readonly ["two-columns-share-one-draft-and-overlay", "column-selection-never-dismisses", "confirm-commits-a-complete-available-HH:mm", "cancel-discards-edits", "external-value-reconciles-draft", "inline-parent-owns-confirmation", "unavailable-options-never-activate", "midnight-is-a-valid-value", "wheel-centers-available-slots-without-initial-commit", "wheel-adjustment-preserves-confirm-and-cancel", "confirm-waits-for-both-columns-to-stop"];
};
//# sourceMappingURL=time-picker.d.ts.map