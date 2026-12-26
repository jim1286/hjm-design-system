import type { ComponentRef } from "react";
import { type NumberFieldGrouping, type NumberFieldSize, type NumberFieldStepperVisibility, type NumberFieldValue } from "@hjmds/design-contracts/components/number-field";
import { forwardRef } from "react";
import { TextInput, type TextInputProps } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
type NativeNumberInputProps = Omit<TextInputProps, "accessibilityActions" | "accessibilityHint" | "accessibilityLabel" | "accessibilityRole" | "accessibilityState" | "accessibilityValue" | "defaultValue" | "editable" | "inputMode" | "keyboardType" | "multiline" | "onAccessibilityAction" | "onChangeText" | "readOnly" | "style" | "value">;
export type NumberFieldProps = NativeNumberInputProps & Readonly<{
    label: string;
    min: number;
    max: number;
    step?: number;
    /** One −/+ press (and arrow key / accessibility step) moves by this; typed values still snap to `step`. Default `step`. */
    stepperStep?: number;
    value?: NumberFieldValue;
    defaultValue?: NumberFieldValue;
    onValueChange?: (value: NumberFieldValue) => void;
    /**
     * `false` while the value given is outside `min`–`max`, or the text in the field is not a value it reports (below
     * `min` awaiting more digits, or incomplete like `-`): a save must not take the value then. `true` again
     * once the text reports a value or blur corrects it. Called on changes only; the field starts valid.
     */
    onDraftValidityChange?: (valid: boolean) => void;
    description?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    size?: NumberFieldSize;
    /** Product-localized accessible name for the decrement action. */
    decrementLabel: string;
    /** Product-localized accessible name for the increment action. */
    incrementLabel: string;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** Optional product formatting for assistive output, never the editable text. */
    getValueText?: (value: number) => string;
    inputMode?: "decimal" | "numeric" | "text";
    /**
     * `thousands`: the comma every three integer digits while typing ("100000" shows as "100,000"); the caret stays on
     * the digit just typed and pasted "1,234" reads as 1234. `onValueChange` gets the same numbers as without it.
     * Default `none` (as before).
     */
    grouping?: NumberFieldGrouping;
    /** `hidden`: no −/+ buttons; the value starts at the field's inset like a TextField. Default `visible`. */
    stepperVisibility?: NumberFieldStepperVisibility;
    /** Canonical layout-only placement for the complete field. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Expo-independent exact numeric input sharing the Web range/step resolver. */
export declare const NumberField: ReturnType<typeof forwardRef<ComponentRef<typeof TextInput>, NumberFieldProps>>;
export {};
//# sourceMappingURL=number-field.d.ts.map