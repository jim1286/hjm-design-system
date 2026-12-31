import type { HjmCompositionStyleProp } from "./composition-style.js";
export type RulerPickerProps = Readonly<{
    label: string;
    min: number;
    max: number;
    step?: number;
    value?: number;
    defaultValue?: number;
    /** Every step the ruler passes. */
    onValueChange?: (value: number) => void;
    /** Once, when the ruler comes to rest on another value, and after a screen reader step. */
    onValueCommitted?: (value: number) => void;
    /** Product-localized text of the chosen value, for example "172 cm". Also what is spoken. */
    getValueText?: (value: number) => string;
    /** Text under a long tick. Default the number. */
    getTickText?: (value: number) => string;
    decrementLabel: string;
    incrementLabel: string;
    /** Ticks between two numbers. */
    majorEvery?: number;
    disabled?: boolean;
    layoutStyle?: HjmCompositionStyleProp;
    testID?: string;
}>;
/**
 * RulerPicker (beta): slide the ruler, read the value at the needle. Only the ticks near the screen are drawn. Numbers
 * grow to the right in either reading direction, as on a ruler.
 */
export declare function RulerPicker({ label, min, max, step, value, defaultValue, onValueChange, onValueCommitted, getValueText, getTickText, decrementLabel, incrementLabel, majorEvery, disabled, layoutStyle, testID }: RulerPickerProps): import("react").JSX.Element;
//# sourceMappingURL=ruler-picker.d.ts.map