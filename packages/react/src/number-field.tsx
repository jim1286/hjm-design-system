"use client";

import { isBrowserChord } from "./internal/key-chord.js";
import { fieldGlyphSize } from "./internal/field-end.js";
import {
  commitNumberFieldInput,
  editGroupedNumberFieldText,
  groupNumberFieldDraft,
  isNumberFieldEditRefused,
  numberFieldRecipe,
  resolveNumberFieldHoldInterval,
  parseNumberFieldInput,
  isNumberFieldValueOutOfRange,
  resolveNumberFieldDescriptor,
  resolveNumberFieldInputStepperState,
  resolveNumberFieldTypedValue,
  stepNumberFieldInput,
  type NumberFieldGrouping,
  type NumberFieldSize,
  type NumberFieldStepperVisibility,
  type NumberFieldValue,
} from "@hjmds/design-contracts/components/number-field";
import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { classNames, composeRefs, isAriaInvalid, useControllableState } from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { FieldError } from "./internal/field-error.js";
import { FieldInsideStack, fieldInsideClass, isVisibleFieldLabel, pressFieldFrame } from "./internal/field-inside.js";
import { Minus, Plus } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";

type NativeNumberInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | "aria-errormessage"
  | "aria-valuemax"
  | "aria-valuemin"
  | "aria-valuenow"
  | "aria-valuetext"
  | "children"
  | "className"
  | "defaultValue"
  | "disabled"
  | "max"
  | "min"
  | "onChange"
  | "readOnly"
  | "required"
  | "role"
  | "size"
  | "step"
  | "type"
  | "value"
>;

export type NumberFieldProps = NativeNumberInputProps &
  Readonly<{
    label: ReactNode;
    min: number;
    max: number;
    step?: number;
    /** One −/+ press (and arrow key / accessibility step) moves by this; typed values still snap to `step`. Default `step`. */
    stepperStep?: number;
    value?: NumberFieldValue;
    defaultValue?: NumberFieldValue;
    onValueChange?: (value: NumberFieldValue) => void;
    /**
     * `false` while the value given is outside `min`–`max`, or the text in the field is not a value blur keeps (below
     * `min` awaiting more digits, or incomplete like `-`: blur corrects it or restores the last value). `true` again
     * once the text holds a value or blur corrects it. Called on changes only; the field starts valid. Same as Native.
     */
    onDraftValidityChange?: (valid: boolean) => void;
    description?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    size?: NumberFieldSize;
    /** Product-localized accessible name for the decrement action. */
    decrementLabel: string;
    /** Product-localized accessible name for the increment action. */
    incrementLabel: string;
    /** Optional product formatting for assistive output, never the editable text. */
    getValueText?: (value: number) => string;
    /**
     * `thousands`: the comma every three integer digits while typing ("100000" shows as "100,000"); the caret stays on
     * the digit just typed and pasted "1,234" reads as 1234. `onValueChange` gets the same numbers as without it.
     * Default `none` (as before).
     */
    grouping?: NumberFieldGrouping;
    /** `hidden`: no −/+ buttons; the value starts at the field's inset like a TextField. Arrow keys still step. */
    stepperVisibility?: NumberFieldStepperVisibility;
    className?: string;
    inputClassName?: string;
    /**
     * Canonical layout-only placement on the field frame. `style` keeps going to
     * the input element, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

function valueToInput(value: NumberFieldValue): string {
  return value === null ? "" : String(value);
}

function defaultInputMode(min: number, step: number): "decimal" | "numeric" | "text" {
  if (min < 0) return "text";
  return Number.isInteger(step) ? "numeric" : "decimal";
}

/**
 * Exact numeric entry with a nullable draft and explicit single-step actions.
 * Typing commits on blur; steppers and ArrowUp/ArrowDown commit immediately.
 */
export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(
  function NumberField(
    {
      id,
      label,
      min,
      max,
      step,
      stepperStep,
      value,
      defaultValue = null,
      onValueChange,
      onDraftValidityChange,
      description,
      error,
      required = false,
      disabled = false,
      readOnly = false,
      size = "medium",
      decrementLabel,
      incrementLabel,
      getValueText,
      grouping = numberFieldRecipe.defaults.grouping,
      stepperVisibility = numberFieldRecipe.defaults.stepperVisibility,
      className,
      inputClassName,
      layoutStyle,
      inputMode,
      onBlur,
      onFocus,
      onKeyDown,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...inputProps
    },
    forwardedRef,
  ) {
    const generatedId = useId();
    const controlId = id ?? `hjm-number-${generatedId.replaceAll(":", "")}`;
    const descriptionId = `${controlId}-description`;
    const errorId = `${controlId}-error`;
    const inputRef = useRef<HTMLInputElement>(null);
    const controlled = value !== undefined;
    const controlledAtMount = useRef(controlled);
    if (controlledAtMount.current !== controlled) {
      throw new Error("HJM components cannot switch between controlled and uncontrolled state");
    }
    const [currentValue, setCurrentValue] = useControllableState<NumberFieldValue>({
      ...(controlled ? { value } : {}),
      defaultValue,
      ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const descriptor = resolveNumberFieldDescriptor({
      value: currentValue,
      min,
      max,
      ...(step === undefined ? {} : { step }),
      ...(stepperStep === undefined ? {} : { stepperStep }),
    });
    const [draft, setDraft] = useState(() => valueToInput(currentValue));
    const [focused, setFocused] = useState(false);
    const stepper = resolveNumberFieldInputStepperState(draft, descriptor);

    useEffect(() => {
      setDraft(valueToInput(currentValue));
    }, [currentValue]);
    // Same signal as Native (resolveNumberFieldTypedValue undefined: text below min awaiting more digits, or incomplete).
    // A press blurs a Web field first, so blur has corrected such text before a click lands; a form shared with Native
    // reads the same signal to refuse a save and say why with `error` (2026-12-20 Utilverse QA round 35 B).
    // Typing never leaves text past a bound (it is refused or settles), so `settle` here is a given value outside the range.
    const typed = resolveNumberFieldTypedValue(draft, descriptor);
    const draftValid = typed !== undefined && !typed.settle;
    const draftValidityListener = useRef(onDraftValidityChange);
    draftValidityListener.current = onDraftValidityChange;
    const reportedDraftValidity = useRef(true);
    useEffect(() => {
      if (reportedDraftValidity.current === draftValid) return;
      reportedDraftValidity.current = draftValid;
      draftValidityListener.current?.(draftValid);
    }, [draftValid]);

    const restoreOrDisplay = (next: NumberFieldValue) => {
      setDraft(valueToInput(controlled ? currentValue : next));
    };

    // Same settling rule as Native (2026-12-09 user decision, resolveNumberFieldTypedValue): text past a bound that more
    // typing only moves further from settles on that bound at once; everything else waits for blur or Enter.
    // Grouping is display only (as Native): `draft` stays the separator-free text the parser reads. A regrouped edit
    // puts the caret back on the digit just typed once React has written the new value (which moves it to the end).
    const grouped = grouping === "thousands";
    const shown = grouped ? groupNumberFieldDraft(draft) : draft;
    const pendingCaret = useRef<number | null>(null);
    useLayoutEffect(() => {
      const caret = pendingCaret.current;
      pendingCaret.current = null;
      if (caret === null || document.activeElement !== inputRef.current) return;
      inputRef.current?.setSelectionRange(caret, caret);
    });
    const typeDraft = (typed: string, caret: number | null, deletion: "backward" | "forward") => {
      let text = typed;
      if (grouped) {
        const edit = editGroupedNumberFieldText(shown, typed, caret ?? undefined, deletion);
        text = edit.draft;
        if (isNumberFieldEditRefused(draft, text, descriptor)) return;
        pendingCaret.current = edit.caret;
      } else if (isNumberFieldEditRefused(draft, text, descriptor)) return;
      setDraft(text);
      if (disabled || readOnly) return;
      // Only the settling part of the shared typed-value rule: a press blurs a Web field before it lands, so the other
      // typed values (off-grid ones snapped) reach the owner from the blur commit, which applies the same snap.
      const reported = resolveNumberFieldTypedValue(text, descriptor);
      if (reported === undefined || !reported.settle) return;
      setDraft(valueToInput(reported.value));
      if (grouped) pendingCaret.current = groupNumberFieldDraft(valueToInput(reported.value)).length;
      if (!Object.is(reported.value, currentValue)) setCurrentValue(reported.value);
    };
    const commitDraft = () => {
      // Leaving a field nobody typed in reports nothing: a given value off the grid or outside the range stays as given.
      if (disabled || readOnly || draft === valueToInput(currentValue)) return;
      const next = commitNumberFieldInput(draft, descriptor);
      if (next === undefined) {
        setDraft(valueToInput(currentValue));
        return;
      }
      if (!Object.is(next, currentValue)) setCurrentValue(next);
      restoreOrDisplay(next);
    };

    const stepValue = (direction: "increment" | "decrement") => {
      if (disabled || readOnly) return;
      const next = stepNumberFieldInput(draft, descriptor, direction);
      if (!Object.is(next, currentValue)) setCurrentValue(next);
      restoreOrDisplay(next);
      inputRef.current?.focus({ preventScroll: true });
    };

    // Holding a stepper repeats it. The release still clicks, so a hold that already stepped swallows that click.
    const latestStep = useRef(stepValue);
    latestStep.current = stepValue;
    const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const held = useRef(false);
    const endHold = () => { clearTimeout(holdTimer.current); holdTimer.current = undefined; };
    useEffect(() => endHold, []);
    const holdProps = (direction: "increment" | "decrement") => ({
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        endHold();
        held.current = false;
        if (event.button !== 0) return;
        const button = event.currentTarget;
        const repeat = (count: number) => {
          if (button.disabled || !button.isConnected) { endHold(); return; }
          held.current = true;
          latestStep.current(direction);
          holdTimer.current = setTimeout(() => repeat(count + 1), resolveNumberFieldHoldInterval(count));
        };
        holdTimer.current = setTimeout(() => repeat(0), numberFieldRecipe.stepper.hold.delay);
      },
      onPointerUp: endHold,
      onPointerLeave: endHold,
      onPointerCancel: endHold,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        endHold();
        // Only the click of that same press is swallowed. A hold may end without one (released outside, or the button
        // turned off at the bound), and the next keyboard or screen-reader press, which has no pointer (`detail` 0),
        // was swallowed instead (2026-12-23).
        const swallowed = held.current && event.detail > 0;
        held.current = false;
        if (!swallowed) stepValue(direction);
      },
    });

    const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
      setFocused(true);
      onFocus?.(event);
    };
    const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
      setFocused(false);
      commitDraft();
      onBlur?.(event);
    };
    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || disabled || readOnly || event.nativeEvent.isComposing || event.keyCode === 229) return;
      if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !isBrowserChord(event)) {
        event.preventDefault();
        stepValue(event.key === "ArrowUp" ? "increment" : "decrement");
      } else if (event.key === "Enter") {
        commitDraft();
      }
    };

    const unavailable = disabled || readOnly;
    const steppers = stepperVisibility === "visible";
    const hasInvalidState = Boolean(error) || isAriaInvalid(ariaInvalid);
    const state = disabled
      ? "disabled"
      : hasInvalidState
        ? "invalid"
        : focused
          ? "focused"
          : "idle";
    const describedBy = [
      ariaDescribedBy,
      description ? descriptionId : undefined,
      error ? errorId : undefined,
    ].filter(Boolean).join(" ") || undefined;
    const parsedDraft = parseNumberFieldInput(draft);
    const announcedValue =
      typeof parsedDraft === "number" && parsedDraft >= min && parsedDraft <= max
        ? parsedDraft
        : currentValue;
    const valueText = announcedValue === null ? undefined : getValueText?.(announcedValue);
    // Assistive technology hears that the given value is outside the range; the red frame and words wait for `error`.
    const outOfRange = !draftValid && isNumberFieldValueOutOfRange(descriptor);

    // Between two steppers the value is centred, and a label over it would not stand on any edge of the frame.
    const labelInside = !steppers && isVisibleFieldLabel(label);
    const editor = (
      <input
        {...inputProps}
        ref={composeRefs(inputRef, forwardedRef)}
        id={controlId}
        type="text"
        role="spinbutton"
        className={classNames(
          "hjm-field__input",
          "hjm-number-field__input",
          inputClassName,
        )}
        value={shown}
        inputMode={inputMode ?? defaultInputMode(min, descriptor.step)}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={error || (outOfRange && !isAriaInvalid(ariaInvalid)) ? true : ariaInvalid}
        aria-describedby={describedBy}
        {...(error ? { "aria-errormessage": errorId } : {})}
        aria-valuemin={min}
        aria-valuemax={max}
        {...(announcedValue === null ? {} : { "aria-valuenow": announcedValue })}
        {...(valueText === undefined ? {} : { "aria-valuetext": valueText })}
        onChange={(event) => typeDraft(
          event.currentTarget.value,
          event.currentTarget.selectionStart,
          (event.nativeEvent as InputEvent).inputType === "deleteContentForward" ? "forward" : "backward",
        )}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    );

    return (
      <div
        className={classNames("hjm-field", "hjm-number-field", className)}
        // fieldRecipe.disabledScope fades label and control; the amount is this component's
        // recipe (numberFieldRecipe.states), as on Native — the frame default is fieldRecipe's.
        style={disabled
          ? ({ ...layoutStyle, "--hjm-field-disabled-opacity": numberFieldRecipe.states.disabledOpacity } as CSSProperties)
          : layoutStyle}
        data-availability={disabled ? "disabled" : readOnly ? "readOnly" : "enabled"}
        data-size={size}
        data-steppers={stepperVisibility}
        data-state={state}
        data-invalid={hasInvalidState || undefined}
        data-value={currentValue === null ? "empty" : "filled"}
      >
        {labelInside ? null : <label className="hjm-field__label" htmlFor={controlId}>
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>}
        <div className={classNames("hjm-field__control hjm-number-field__control", labelInside && fieldInsideClass)} {...(labelInside ? { onMouseDown: pressFieldFrame } : {})}>
          {steppers ? <button
            type="button"
            aria-controls={controlId}
            aria-label={decrementLabel}
            className="hjm-number-field__stepper"
            data-direction="decrement"
            disabled={unavailable || stepper.decrementDisabled}
            {...holdProps("decrement")}
            onMouseDown={(event) => event.preventDefault()}
            tabIndex={-1}
          >
            <LucideGlyph node={Minus} size={fieldGlyphSize} />
          </button> : null}
          {labelInside ? <FieldInsideStack label={label} required={required} htmlFor={controlId}>{editor}</FieldInsideStack> : editor}
          {steppers ? <button
            type="button"
            aria-controls={controlId}
            aria-label={incrementLabel}
            className="hjm-number-field__stepper"
            data-direction="increment"
            disabled={unavailable || stepper.incrementDisabled}
            {...holdProps("increment")}
            onMouseDown={(event) => event.preventDefault()}
            tabIndex={-1}
          >
            <LucideGlyph node={Plus} size={fieldGlyphSize} />
          </button> : null}
        </div>
        {/* The hint stays beside an error, as Field does. */}
        {description ? (
          <div id={descriptionId} className="hjm-field__description">{description}</div>
        ) : null}
        <FieldError id={errorId} error={error} />
      </div>
    );
  },
);
