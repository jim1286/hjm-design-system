/**
 * Shared by NumberField and Slider: both solve "pick a number within a range."
 * Keeping min/max/step/value judgment in one place keeps the two components
 * from drifting into two different meanings of the same numeric domain.
 */
export type NumericRangeConfig = Readonly<{
    min: number;
    max: number;
    step?: number;
}>;
export declare const numericRangeDefaults: {
    readonly step: 1;
};
export declare function assertFiniteNumber(value: number, field: string): void;
/**
 * Rejects only what is wrong however the data moves. `max` often follows data (one page left, a balance of 500 beside a
 * stepper of 1,000), so a range of one number and a step wider than the range are drawn: snapping still ends inside.
 */
export declare function validateNumericRangeConfig(config: NumericRangeConfig): void;
export declare function clampToRange(value: number, config: NumericRangeConfig): number;
/**
 * Snaps to the nearest step from `min`, then clamps into [min, max]. The grid is counted in exact decimal integers at
 * the finest precision of value, min and step: dividing the floats rounded 6.85 / 0.1 = 68.49999… down, saving a typed
 * 6.85 as 6.8 while 2.35 / 0.1 = 23.500…04 went up to 2.4 (2026-12-19 Utilverse QA round 31). A value exactly halfway between two
 * grid values goes to the one farther from zero, as written rounding does (6.85 → 6.9, −6.85 → −6.9).
 */
export declare function snapToStep(value: number, config: NumericRangeConfig): number;
/** Move to the next valid grid boundary in the requested direction. */
export declare function stepNumericValue(value: number, config: NumericRangeConfig, direction: "increment" | "decrement"): number;
/**
 * `null` means no value has been entered yet — distinct from any in-range
 * number, including `min`. Products decide whether empty is allowed to submit.
 */
export type NumberFieldValue = number | null;
/**
 * Parses the renderer's editable text without guessing at locale, currency,
 * or unit formatting. Empty text is a first-class `null` value; `undefined`
 * means the draft is not a complete finite decimal number yet.
 *
 * Exponent notation is accepted because `String(number)` may produce it for
 * very small or large finite values. Renderers keep incomplete drafts such as
 * `-` or `1e` locally and only commit once this parser succeeds.
 */
export declare function parseNumberFieldInput(input: string): NumberFieldValue | undefined;
/**
 * Turns an editable draft into a model value at blur/submit boundaries.
 * Direct input is clamped and snapped with the same range math used by the
 * steppers and Slider. Invalid/incomplete text remains `undefined`, allowing a
 * renderer to restore the last committed value without inventing an error.
 */
export declare function commitNumberFieldInput(input: string, config: NumericRangeConfig): NumberFieldValue | undefined;
export type NumberFieldTypedValue = Readonly<{
    /** The value to report now: what blur would commit for this text. */
    value: NumberFieldValue;
    /** `true`: the field also shows `value` in place of the typed text (past a bound that more typing only moves from). */
    settle: boolean;
}>;
/**
 * What one keystroke reports, before any blur. React Native gives no blur when another button is pressed with the
 * keyboard up (every HJM ScreenLayout and Sheet keeps taps, keyboardShouldPersistTaps), so a save reads the value from
 * this, never from blur. It is the value blur would commit: text off the `step` grid reports its nearest grid value
 * while the text stays as typed (62.47 at step 0.1 reports 62.5; reporting the last on-grid value saved 62.4, 2026-12-19
 * Utilverse QA round 29 B). Text past a bound that more typing can only move further from (above a non-negative max,
 * below a non-positive min) settles on that bound, text included, unless the field refuses the edit
 * (`isNumberFieldEditRefused`) (999999999990 saved as 0, 2026-12-09 QA; user
 * decision). Incomplete text, and text below min (or above a negative max) that more digits can still bring into the
 * range, report nothing (`undefined`) until blur. The owner then still holds the value from before that text, so
 * renderers tell it with `onDraftValidityChange(false)` (min 1 showing "0" saved 1, 2026-12-20 Utilverse QA round 35 B).
 */
export declare function resolveNumberFieldTypedValue(input: string, descriptor: NumberFieldDescriptor): NumberFieldTypedValue | undefined;
/**
 * Whether an edit only adds digits that carry the number past its bound: the field then keeps what it showed. Settling
 * on the bound there replaced a finished 140 with 999 when 0 was pressed once too often, a wrong value that no range
 * check can tell (2026-12-30 Utilverse QA; owner decision, narrowing that of 2026-12-09). Text that replaces the number
 * or fills an empty or 0 field (a paste) has no number to keep and still settles (`resolveNumberFieldTypedValue`), except
 * a single digit, which is a keystroke. Several digits may arrive in one edit when typing outruns the restored text.
 * Both drafts are without separators.
 */
export declare function isNumberFieldEditRefused(previousDraft: string, nextDraft: string, descriptor: NumberFieldDescriptor): boolean;
/**
 * Digit grouping shown while editing (2026-12-13 Utilverse 더치페이 QA: "100000" could not be read at a glance as
 * 100,000). `thousands` inserts the ASCII comma every three integer digits. It is the counterpart of the parser's
 * ASCII "." decimal point, so the grammar stays locale-neutral: locale separators (de "1.000,5", fr thin spaces) remain
 * out of scope, as the contract doc states. The comma is display only: the model value, `onValueChange` and the draft
 * that `parseNumberFieldInput` reads never contain it.
 */
export type NumberFieldGrouping = "none" | "thousands";
export type NumberFieldStepperVisibility = "visible" | "hidden";
export declare const numberFieldGroupSeparator = ",";
/**
 * Drops zeros in front of the first significant integer digit that sit left of the caret ("052|" → "52", "-07|" → "-7",
 * "00|" → "0"), keeping the one zero before a point ("0.5"). Zeros right of the caret stay: deleting the 1 of "1|000"
 * leaves "000" for the next digit typed there. Blur already read "052" as 52, but the field showed "052" until then, so
 * a digit typed beside a 0 placeholder read as 520 (2026-12-18 Utilverse QA round 17, 분 칸). `caret` defaults to the end.
 */
export declare function trimNumberFieldLeadingZeros(draft: string, caret?: number): string;
/**
 * Where the caret is after an edit the host reported without it (React Native's onChangeText): the end of the edited
 * span, from the longest common prefix and then the common suffix of the rest, so typing at the end lands at the end.
 */
export declare function inferNumberFieldEditCaret(previousText: string, nextText: string): number;
/** Removes grouping separators from text the field shows (or the person pasted), giving the draft the parser reads. */
export declare function ungroupNumberFieldText(text: string): string;
/**
 * Inserts the separator into the integer digits of a draft. Only a sign, digits and an optional decimal tail are
 * grouped; exponent forms and incomplete or invalid text are shown as they are, so grouping never changes what blur
 * will parse.
 */
export declare function groupNumberFieldDraft(draft: string): string;
export type NumberFieldGroupedEdit = Readonly<{
    /** The draft without separators: what parse/commit read. */
    draft: string;
    /** What the field shows. */
    text: string;
    /** Caret position in `text`. */
    caret: number;
}>;
/**
 * Resolves one edit of a grouped field. `previousText` is what the field showed, `nextText` what the host reports
 * after the keystroke or paste, `caret` the caret in `nextText` when the host knows it (Web `selectionStart`, Native
 * the change event's `selection`).
 * Without it the caret is the end of the edited span: the longest common prefix, then the common suffix of the rest,
 * which lands typing at the end on the end. The caret keeps its place among digits, so a separator appearing or moving
 * to its left does not push it off the digit just typed. Removing only a separator (backspace right after a comma)
 * removes the digit it separated, `deletion` saying on which side (forward Delete on Web; mobile keyboards only
 * delete backward), instead of a keystroke that changes nothing. The caret tells that apart from "10000" pasted over
 * "10,000", which leaves the same text: a deletion leaves the caret where the comma was, a paste after what it put in
 * (2026-12-25: that paste became 1,000).
 */
export declare function editGroupedNumberFieldText(previousText: string, nextText: string, caret?: number, deletion?: "backward" | "forward"): NumberFieldGroupedEdit;
export type NumberFieldDescriptor = Readonly<{
    value: NumberFieldValue;
    min: number;
    max: number;
    step?: number;
    /**
     * How far one −/+ press, accessibility increment/decrement or arrow key moves the value; typed values still snap to
     * `step`. Omitted: the stepper moves by `step` (unchanged). 2026-12-18 Utilverse HOME_WIDGETS_DESIGN §9-8: one `step`
     * set both the typed grid and the stepper amount, so a 1,000원 stepper turned a typed 38,500 into 39,000.
     */
    stepperStep?: number;
}>;
export type ResolvedNumberFieldDescriptor = Omit<NumberFieldDescriptor, "step"> & Readonly<{
    step: number;
}>;
/**
 * A value outside the range is not an error here: `max` can fall under a value the product still holds (a sheet that
 * clears its item while closing), and throwing closed the whole screen (2026-12-24 Utilverse). The value stays as given,
 * so the screen and the product's state agree, until the person types or steps (`isNumberFieldValueOutOfRange`).
 */
export declare function validateNumberFieldDescriptor(descriptor: NumberFieldDescriptor): void;
export declare function isNumberFieldValueOutOfRange({ value, min, max }: NumberFieldDescriptor): boolean;
export declare function resolveNumberFieldDescriptor(descriptor: NumberFieldDescriptor): ResolvedNumberFieldDescriptor;
export type NumberFieldStepperState = Readonly<{
    incrementDisabled: boolean;
    decrementDisabled: boolean;
}>;
/** Empty has no boundary yet, so neither direction is disabled; a value outside the range keeps the one that leads back. */
export declare function resolveNumberFieldStepperState(descriptor: NumberFieldDescriptor): NumberFieldStepperState;
/** Resolve stepper availability from the visible draft, falling back safely. */
export declare function resolveNumberFieldInputStepperState(input: string, descriptor: NumberFieldDescriptor): NumberFieldStepperState;
export declare function stepNumberFieldValue(descriptor: NumberFieldDescriptor, direction: "increment" | "decrement"): number;
/**
 * Resolves a step action from the editable draft without first snapping and
 * then stepping a second time. Off-grid drafts move to the next valid boundary
 * in the requested direction; invalid drafts fall back to the committed model.
 */
export declare function stepNumberFieldInput(input: string, descriptor: NumberFieldDescriptor, direction: "increment" | "decrement"): number;
export type NumberFieldSize = "medium" | "large";
/**
 * Reuses the Field frame (`fieldFrameContract`) and form support copy
 * (`formSupportContract`) verbatim — a second field frame would drift from
 * Field the first time either one's border or height changes.
 */
/** Milliseconds before the next repeat of a held stepper; `repeat` counts the repeats already made. */
export declare function resolveNumberFieldHoldInterval(repeat: number): number;
export declare const numberFieldRecipe: {
    readonly slots: readonly ["root", "frame", "input", "decrement", "increment", "description", "error"];
    readonly defaults: {
        readonly size: "medium";
        readonly grouping: "none";
        readonly stepperVisibility: "visible";
    };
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
    readonly support: {
        readonly label: {
            readonly color: Readonly<{
                source: "theme";
                key: "textBody";
                alpha?: number;
            }>;
            readonly textVariant: "body";
            readonly fontWeight: "500";
        };
        readonly hint: {
            readonly color: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly textVariant: "label";
        };
        readonly error: {
            readonly color: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly textVariant: "label";
        };
        readonly gap: 8;
    };
    /**
     * `stepperVisibility="hidden"` (2026-12-13 Utilverse QA: an amount of 38,500원 is typed, never stepped by 1): without
     * the steppers the value is no longer centred between two buttons, so it reads like a TextField — start-aligned
     * with the field frame's inset. Arrow keys (Web) and the increment/decrement accessibility actions still step.
     */
    readonly stepperless: {
        readonly paddingHorizontal: 16;
        readonly textAlign: "start";
    };
    readonly sizes: {
        readonly medium: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 4;
            readonly textVariant: "bodyLarge";
            readonly stepperDiameter: 44;
        };
        readonly large: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 8;
            readonly textVariant: "bodyLarge";
            readonly stepperDiameter: 44;
        };
    };
    readonly value: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly numericVariant: "tabular";
    };
    readonly stepper: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly minTarget: 44;
        /** The frame is `surface`, so a press needs its own fill to be seen at all. */
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        /**
         * Holding a stepper repeats it: after `delay` one step every `interval`, `acceleration` ms sooner each time down to
         * `fastestInterval` (`resolveNumberFieldHoldInterval`).
         */
        readonly hold: {
            readonly delay: 400;
            readonly interval: 100;
            readonly fastestInterval: 50;
            readonly acceleration: 10;
        };
    };
    readonly states: {
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly disabledOpacity: 0.5;
    };
};
/**
 * Held-repeat on the stepper buttons is deliberately not part of this
 * contract: no product using NumberField has measured demand for press-and-
 * hold, and adding it now would mean guessing at a repeat-rate/acceleration
 * curve nobody has validated. A single activation per press only.
 */
export declare const numberFieldBehavior: {
    readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
    readonly events: readonly ["onDraftValidityChange"];
    readonly stateAxes: {
        readonly availability: readonly ["enabled", "disabled", "readOnly"];
        readonly value: readonly ["empty", "filled"];
        readonly validation: readonly ["valid", "invalid"];
    };
    readonly web: {
        readonly roles: readonly ["spinbutton"];
        readonly keyboard: readonly ["Tab", "ArrowUp", "ArrowDown"];
        readonly focus: "native";
    };
    readonly native: {
        readonly roles: readonly ["text", "button"];
        readonly states: readonly ["disabled"];
        readonly actions: readonly ["focus", "setText", "increment", "decrement"];
    };
    readonly scenarios: readonly ["value-and-range-are-independent-controlled-inputs", "stepper-buttons-disable-at-min-and-max", "empty-disables-neither-stepper-direction", "keyboard-arrow-up-down-step-like-the-stepper-buttons", "invalid-is-a-numberfield-only-axis-independent-of-range", "text-that-reports-no-value-is-signalled-to-the-owner", "holding-a-stepper-repeats-the-same-step-and-stops-on-release-or-at-the-bound"];
};
//# sourceMappingURL=number-field.d.ts.map