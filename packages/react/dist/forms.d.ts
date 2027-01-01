import { type FieldAlign, type FieldShape, type FieldVariant } from "@hjmds/design-contracts/recipes/base";
import { type SearchFieldSize } from "@hjmds/design-contracts/recipes";
import { type PasswordFieldAutofillHint, type PasswordFieldSize } from "@hjmds/design-contracts/components/password-field";
import { type OtpFieldSize, type OtpFieldPresentation } from "@hjmds/design-contracts/components/otp-field";
import { type CharacterCountOptions } from "@hjmds/design-contracts/character-count";
import { type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
type FieldCopyProps = Readonly<{
    label?: ReactNode;
    description?: ReactNode;
    error?: ReactNode;
    required?: boolean;
}>;
type FieldFrameProps = HTMLAttributes<HTMLDivElement> & FieldCopyProps & Readonly<{
    controlId: string;
    descriptionId?: string;
    errorId?: string;
    disabled?: boolean;
    focused?: boolean;
    invalid?: boolean;
    variant?: FieldVariant;
    shape?: FieldShape;
    align?: FieldAlign;
    /** Component recipe override of fieldRecipe.disabledOpacity (OtpField). */
    disabledOpacity?: number;
    /** The control draws the label inside its own frame (fieldRecipe.inside), so this frame does not draw it above. */
    labelInside?: boolean;
    children: ReactNode;
    /** Canonical layout-only placement on the field frame (`.hjm-field`), not the input. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export type FieldControlProps = Readonly<{
    id: string;
    required: boolean;
    disabled: boolean;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
}>;
export type FieldProps = Omit<FieldFrameProps, "children" | "descriptionId" | "errorId" | "disabledOpacity" | "labelInside"> & Readonly<{
    label: ReactNode;
    children: ReactNode | ((props: FieldControlProps) => ReactNode);
}>;
/** Generic frame for custom native controls; `controlId` keeps the label explicit. */
export declare function Field({ controlId, description, error, required, disabled, children, ...props }: FieldProps): import("react").JSX.Element;
type SharedInputProps = FieldCopyProps & Readonly<{
    variant?: FieldVariant;
    shape?: FieldShape;
    /**
     * Text placement inside the control. `start` follows the resolved
     * direction; `center` suits a short, ceremonial single value such as a
     * nickname or a code. Replaces a `text-align` override.
     */
    align?: FieldAlign;
    leading?: ReactNode;
    trailing?: ReactNode;
    fieldClassName?: string;
    /**
     * Canonical layout-only placement on the field frame. `style` keeps going to
     * the input element, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * Page-entry target: true prefers this field, false excludes it, omission uses tree order. Only chooses during
     * entry; revealing a field after interaction does not focus it. Bottom sheets disable automatic input focus.
     */
    initialFocusTarget?: boolean;
}>;
/** TextField and TextArea only; SearchField, PasswordField and OtpField have no free-text limit to count. */
type CharacterCountProps = Readonly<{
    /**
     * Shows `length/max` and the product's sentence for the current status under the control
     * (`resolveCharacterCount`). `overflow: "block"` (default) also sets the platform `maxLength`; do not pass
     * `maxLength` together with it.
     */
    characterCount?: CharacterCountOptions;
}>;
export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & SharedInputProps & CharacterCountProps & Readonly<{
    /**
     * Receives the next string value, the same callback name and shape as the
     * Native TextField. Web TextArea retains the DOM `onChange` callback. Before 1.5.0 Web TextField only had
     * the DOM `onChange`, so shared form code needed a platform branch. Both
     * fire; `onChange` stays for event access.
     */
    onValueChange?: (value: string) => void;
}>;
export declare const TextField: import("react").ForwardRefExoticComponent<Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & Readonly<{
    label?: ReactNode;
    description?: ReactNode;
    error?: ReactNode;
    required?: boolean;
}> & Readonly<{
    variant?: FieldVariant;
    shape?: FieldShape;
    /**
     * Text placement inside the control. `start` follows the resolved
     * direction; `center` suits a short, ceremonial single value such as a
     * nickname or a code. Replaces a `text-align` override.
     */
    align?: FieldAlign;
    leading?: ReactNode;
    trailing?: ReactNode;
    fieldClassName?: string;
    /**
     * Canonical layout-only placement on the field frame. `style` keeps going to
     * the input element, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * Page-entry target: true prefers this field, false excludes it, omission uses tree order. Only chooses during
     * entry; revealing a field after interaction does not focus it. Bottom sheets disable automatic input focus.
     */
    initialFocusTarget?: boolean;
}> & Readonly<{
    /**
     * Shows `length/max` and the product's sentence for the current status under the control
     * (`resolveCharacterCount`). `overflow: "block"` (default) also sets the platform `maxLength`; do not pass
     * `maxLength` together with it.
     */
    characterCount?: CharacterCountOptions;
}> & Readonly<{
    /**
     * Receives the next string value, the same callback name and shape as the
     * Native TextField. Web TextArea retains the DOM `onChange` callback. Before 1.5.0 Web TextField only had
     * the DOM `onChange`, so shared form code needed a platform branch. Both
     * fire; `onChange` stays for event access.
     */
    onValueChange?: (value: string) => void;
}> & import("react").RefAttributes<HTMLInputElement>>;
export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & Omit<SharedInputProps, "leading"> & CharacterCountProps & Readonly<{
    /**
     * Action before the text inside the field frame (for example a composer's camera button),
     * vertically centred while the text grows. Mirrors `trailing`; `leading` stays omitted because
     * TextField's `leading` is a decorative affix with muted color, not an action slot.
     */
    leadingAction?: ReactNode;
    /**
     * Lower bound for a growing multiline field, in visible lines. Height is
     * recipe-owned, so this semantic axis replaces a `min-height` override.
     */
    minVisibleLines?: number;
    /** Upper bound for a growing multiline field, in visible lines. */
    maxVisibleLines?: number;
    /**
     * Face for the value the person writes, such as a handwriting font the product loaded (same axis as native).
     * Field chrome keeps the UI face; omitted while the face is still loading.
     */
    contentFontFamily?: string;
}>;
export declare const TextArea: import("react").ForwardRefExoticComponent<TextareaHTMLAttributes<HTMLTextAreaElement> & Omit<SharedInputProps, "leading"> & Readonly<{
    /**
     * Shows `length/max` and the product's sentence for the current status under the control
     * (`resolveCharacterCount`). `overflow: "block"` (default) also sets the platform `maxLength`; do not pass
     * `maxLength` together with it.
     */
    characterCount?: CharacterCountOptions;
}> & Readonly<{
    /**
     * Action before the text inside the field frame (for example a composer's camera button),
     * vertically centred while the text grows. Mirrors `trailing`; `leading` stays omitted because
     * TextField's `leading` is a decorative affix with muted color, not an action slot.
     */
    leadingAction?: ReactNode;
    /**
     * Lower bound for a growing multiline field, in visible lines. Height is
     * recipe-owned, so this semantic axis replaces a `min-height` override.
     */
    minVisibleLines?: number;
    /** Upper bound for a growing multiline field, in visible lines. */
    maxVisibleLines?: number;
    /**
     * Face for the value the person writes, such as a handwriting font the product loaded (same axis as native).
     * Field chrome keeps the UI face; omitted while the face is still loading.
     */
    contentFontFamily?: string;
}> & import("react").RefAttributes<HTMLTextAreaElement>>;
export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "value" | "defaultValue"> & SharedInputProps & Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    size?: SearchFieldSize;
    /** Localized accessible name for the clear action. */
    clearLabel: string;
    onClear?: () => void;
    /** Keeps the input mounted and named while replacing trailing actions with progress. */
    loading?: boolean;
    /** Product icon adapter; the renderer owns size and inherited color. */
    renderSearchIcon?: (props: SearchFieldIconRenderProps) => ReactNode;
    /** Product icon adapter for the clear action. */
    renderClearIcon?: (props: SearchFieldIconRenderProps) => ReactNode;
    /** Optional progress adapter. The default is the canonical CSS spinner. */
    renderLoadingIndicator?: (props: SearchFieldIconRenderProps) => ReactNode;
}>;
export type SearchFieldIconRenderProps = Readonly<{
    color: "currentColor";
    size: number;
}>;
export declare const SearchField: import("react").ForwardRefExoticComponent<Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "type" | "value" | "defaultValue"> & Readonly<{
    label?: ReactNode;
    description?: ReactNode;
    error?: ReactNode;
    required?: boolean;
}> & Readonly<{
    variant?: FieldVariant;
    shape?: FieldShape;
    /**
     * Text placement inside the control. `start` follows the resolved
     * direction; `center` suits a short, ceremonial single value such as a
     * nickname or a code. Replaces a `text-align` override.
     */
    align?: FieldAlign;
    leading?: ReactNode;
    trailing?: ReactNode;
    fieldClassName?: string;
    /**
     * Canonical layout-only placement on the field frame. `style` keeps going to
     * the input element, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * Page-entry target: true prefers this field, false excludes it, omission uses tree order. Only chooses during
     * entry; revealing a field after interaction does not focus it. Bottom sheets disable automatic input focus.
     */
    initialFocusTarget?: boolean;
}> & Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    size?: SearchFieldSize;
    /** Localized accessible name for the clear action. */
    clearLabel: string;
    onClear?: () => void;
    /** Keeps the input mounted and named while replacing trailing actions with progress. */
    loading?: boolean;
    /** Product icon adapter; the renderer owns size and inherited color. */
    renderSearchIcon?: (props: SearchFieldIconRenderProps) => ReactNode;
    /** Product icon adapter for the clear action. */
    renderClearIcon?: (props: SearchFieldIconRenderProps) => ReactNode;
    /** Optional progress adapter. The default is the canonical CSS spinner. */
    renderLoadingIndicator?: (props: SearchFieldIconRenderProps) => ReactNode;
}> & import("react").RefAttributes<HTMLInputElement>>;
export type PasswordFieldToggleRenderProps = Readonly<{
    name: "visibility" | "visibilityOff";
    color: "currentColor";
    size: number;
    revealed: boolean;
    disabled: boolean;
}>;
export type PasswordFieldProps = Omit<TextFieldProps, "autoComplete" | "characterCount" | "defaultValue" | "size" | "trailing" | "type" | "value"> & Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    revealed?: boolean;
    defaultRevealed?: boolean;
    onRevealedChange?: (revealed: boolean) => void;
    autofillHint: PasswordFieldAutofillHint;
    revealLabel: string;
    concealLabel: string;
    size?: PasswordFieldSize;
    renderToggleIcon?: (props: PasswordFieldToggleRenderProps) => ReactNode;
}>;
/** Password input with an independently controlled, selection-safe reveal action. */
export declare const PasswordField: import("react").ForwardRefExoticComponent<Omit<TextFieldProps, "size" | "type" | "value" | "defaultValue" | "trailing" | "autoComplete" | "characterCount"> & Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    revealed?: boolean;
    defaultRevealed?: boolean;
    onRevealedChange?: (revealed: boolean) => void;
    autofillHint: PasswordFieldAutofillHint;
    revealLabel: string;
    concealLabel: string;
    size?: PasswordFieldSize;
    renderToggleIcon?: (props: PasswordFieldToggleRenderProps) => ReactNode;
}> & import("react").RefAttributes<HTMLInputElement>>;
export type OtpFieldProps = Omit<TextFieldProps, "autoComplete" | "characterCount" | "defaultValue" | "leading" | "maxLength" | "shape" | "size" | "trailing" | "type" | "value" | "variant"> & Readonly<{
    length: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onComplete?: (value: string) => void;
    size?: OtpFieldSize;
    presentation?: OtpFieldPresentation;
    busy?: boolean;
}>;
/** One accessible numeric input rendered as decorative OTP slots. */
export declare const OtpField: import("react").ForwardRefExoticComponent<Omit<TextFieldProps, "size" | "type" | "value" | "defaultValue" | "shape" | "variant" | "leading" | "trailing" | "maxLength" | "autoComplete" | "characterCount"> & Readonly<{
    length: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onComplete?: (value: string) => void;
    size?: OtpFieldSize;
    presentation?: OtpFieldPresentation;
    busy?: boolean;
}> & import("react").RefAttributes<HTMLInputElement>>;
export {};
//# sourceMappingURL=forms.d.ts.map