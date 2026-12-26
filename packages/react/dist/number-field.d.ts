import { type NumberFieldGrouping, type NumberFieldSize, type NumberFieldStepperVisibility, type NumberFieldValue } from "@hjmds/design-contracts/components/number-field";
import { type InputHTMLAttributes, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
type NativeNumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "aria-errormessage" | "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "aria-valuetext" | "children" | "className" | "defaultValue" | "disabled" | "max" | "min" | "onChange" | "readOnly" | "required" | "role" | "size" | "step" | "type" | "value">;
export type NumberFieldProps = NativeNumberInputProps & Readonly<{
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
/**
 * Exact numeric entry with a nullable draft and explicit single-step actions.
 * Typing commits on blur; steppers and ArrowUp/ArrowDown commit immediately.
 */
export declare const NumberField: import("react").ForwardRefExoticComponent<NativeNumberInputProps & Readonly<{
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
}> & import("react").RefAttributes<HTMLInputElement>>;
export {};
//# sourceMappingURL=number-field.d.ts.map