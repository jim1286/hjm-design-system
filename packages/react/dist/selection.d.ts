import type { GridDescriptor } from "@hjmds/design-contracts/grid";
import { chipRecipe, type SegmentedControlSize, type SelectionControlPresentation, type SelectionControlSize, type SelectionGroupOrientation, type SelectionGroupOverflow, type SelectionGroupSurface, type SelectionGroupPresentation, type SwitchSize, type SwitchPresentation } from "@hjmds/design-contracts/recipes";
export type { SwitchSize, SwitchPresentation };
import { type CheckboxGroupSelection, type SelectionItemDescriptor } from "@hjmds/design-contracts/behaviors";
import { type ButtonHTMLAttributes, type ChangeEvent, type FieldsetHTMLAttributes, type InputHTMLAttributes, type MouseEvent, type ReactElement, type ReactNode, type RefAttributes } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ChoiceLeadingRenderProps = Readonly<{
    selected: boolean;
    color: "currentColor";
    size: number;
}>;
type ChipBaseProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onChange" | "onClick" | "size"> & Readonly<{
    label: ReactNode;
    size?: keyof typeof chipRecipe.sizes;
    leading?: ReactNode;
    trailing?: ReactNode;
    renderSelectionIndicator?: (props: Readonly<{
        selected: boolean;
        color: "currentColor";
        size: number;
    }>) => ReactNode;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
type ActionChipProps = Readonly<{
    selectionTone?: never;
    selectionMode?: "action";
    selected?: never;
    onPress?: (event: MouseEvent<HTMLButtonElement>) => void;
    onSelectedChange?: never;
}>;
type SelectionChipProps = Readonly<{
    selectionMode: "single" | "multiple";
    /** `brand` paints the selected chip with the opaque primary plate; `neutral` (default) uses the shared selection gray. */
    selectionTone?: "neutral" | "brand";
    selected: boolean;
    onSelectedChange: (selected: boolean) => void;
    onPress?: (event: MouseEvent<HTMLButtonElement>) => void;
}>;
export type ChipProps = ChipBaseProps & (ActionChipProps | SelectionChipProps);
/** Action/filter chip with explicit selection semantics and no hidden state. */
export declare const Chip: import("react").ForwardRefExoticComponent<ChipProps & RefAttributes<HTMLButtonElement>>;
export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "defaultChecked" | "onChange" | "children" | "size"> & Readonly<{
    label: ReactNode;
    description?: ReactNode;
    checked?: boolean;
    defaultChecked?: boolean;
    indeterminate?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    presentation?: SelectionControlPresentation;
    size?: SelectionControlSize;
    renderLeading?: (appearance: ChoiceLeadingRenderProps) => ReactNode;
    /**
     * Canonical layout-only placement on the root `<label>`. `style` keeps going
     * to the native input, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare const Checkbox: import("react").ForwardRefExoticComponent<Omit<InputHTMLAttributes<HTMLInputElement>, "children" | "size" | "type" | "onChange" | "defaultChecked" | "checked"> & Readonly<{
    label: ReactNode;
    description?: ReactNode;
    checked?: boolean;
    defaultChecked?: boolean;
    indeterminate?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    presentation?: SelectionControlPresentation;
    size?: SelectionControlSize;
    renderLeading?: (appearance: ChoiceLeadingRenderProps) => ReactNode;
    /**
     * Canonical layout-only placement on the root `<label>`. `style` keeps going
     * to the native input, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
}> & RefAttributes<HTMLInputElement>>;
type RadioState = Readonly<{
    checked: boolean;
    defaultChecked?: never;
    onCheckedChange(checked: true): void;
}> | Readonly<{
    checked?: never;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: true) => void;
}>;
export type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "defaultChecked" | "onChange" | "children" | "size"> & RadioState & Readonly<{
    label: ReactNode;
    description?: ReactNode;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    presentation?: SelectionControlPresentation;
    size?: SelectionControlSize;
    renderLeading?: (appearance: ChoiceLeadingRenderProps) => ReactNode;
    /**
     * Canonical layout-only placement on the root `<label>`. `style` keeps going
     * to the native input, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Native radio item primitive. Use RadioGroup when the renderer owns group state. */
export declare const Radio: import("react").ForwardRefExoticComponent<RadioProps & RefAttributes<HTMLInputElement>>;
export type CheckboxGroupItem<Key extends string = string> = SelectionItemDescriptor<Key>;
type CheckboxGroupBaseProps<Key extends string> = Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "defaultValue" | "onChange" | "value"> & Readonly<{
    items: readonly CheckboxGroupItem<Key>[];
    label?: string;
    accessibilityLabel?: string;
    description?: ReactNode;
    error?: ReactNode;
    orientation?: SelectionGroupOrientation;
    /** Equal-width responsive options; uses the shared Grid contract instead of intrinsic row widths. */
    grid?: GridDescriptor;
    presentation?: SelectionGroupPresentation;
    /** `presentation="grouped"` only: `card` (default) draws the group's card, `none` leaves it to a host card. */
    groupedSurface?: SelectionGroupSurface;
    /**
     * Chip line overflow, the same meaning as SegmentedControl `overflow`: `wrap` (default) breaks onto more lines,
     * `scroll` keeps one horizontal line and scrolls a focused chip into view. Requires `presentation="chips"`
     * without `grid`.
     */
    overflow?: SelectionGroupOverflow;
    size?: SelectionControlSize;
    /** As RadioGroup: brand fill uses primary/onPrimary; brand-outline keeps canvas and emphasizes the primary border. */
    selectionTone?: "neutral" | "brand" | "brand-outline";
    name?: string;
    required?: boolean;
    readOnly?: boolean;
    renderLeading?: (item: CheckboxGroupItem<Key>, appearance: ChoiceLeadingRenderProps) => ReactNode;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export type CheckboxGroupProps<Key extends string = string> = CheckboxGroupBaseProps<Key> & CheckboxGroupSelection<Key>;
export declare const CheckboxGroup: <Key extends string = string>(props: CheckboxGroupProps<Key> & RefAttributes<HTMLFieldSetElement>) => ReactElement;
export type RadioGroupItem = Readonly<{
    value: string;
    label: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
    /** Independent sibling action; activating it never selects the option. */
    action?: Readonly<{
        label: string;
        accessibilityLabel?: string;
        onAction: () => void;
        disabled?: boolean;
    }>;
}>;
type RadioGroupLabelProps = Readonly<{
    label: ReactNode;
    accessibilityLabel?: string;
}> | Readonly<{
    label?: never;
    accessibilityLabel: string;
}>;
export type RadioGroupProps = Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "defaultValue" | "onChange" | "value"> & RadioGroupLabelProps & Readonly<{
    items: readonly RadioGroupItem[];
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: (value: string) => void;
    orientation?: SelectionGroupOrientation;
    /** One horizontal line of cards or chips, without grid. */
    overflow?: SelectionGroupOverflow;
    /** Equal-width responsive options; uses the shared Grid contract instead of intrinsic row widths. */
    grid?: GridDescriptor;
    presentation?: SelectionGroupPresentation;
    /** `presentation="grouped"` only: `card` (default) draws the group's card, `none` leaves it to a host card. */
    groupedSurface?: SelectionGroupSurface;
    size?: SelectionControlSize;
    /** Hide the decorative dot when a product preview already communicates the choice. */
    indicator?: "default" | "none";
    /** Brand fill uses primary/onPrimary; brand-outline keeps canvas and emphasizes the primary border. */
    selectionTone?: "neutral" | "brand" | "brand-outline";
    description?: ReactNode;
    error?: ReactNode;
    name?: string;
    required?: boolean;
    readOnly?: boolean;
    /** Visual preview only; the item label remains the accessible name. */
    renderLabel?: (item: RadioGroupItem) => ReactNode;
    renderLeading?: (item: RadioGroupItem, appearance: ChoiceLeadingRenderProps) => ReactNode;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare const RadioGroup: import("react").ForwardRefExoticComponent<RadioGroupProps & RefAttributes<HTMLFieldSetElement>>;
export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "role" | "onChange" | "value"> & Readonly<{
    label: ReactNode;
    /** Supporting copy is described separately from the stable accessible name. */
    description?: ReactNode;
    presentation?: SwitchPresentation;
    /** Hide repeated row copy visually while preserving the switch's accessible name. */
    labelVisibility?: "visible" | "hidden";
    checked?: boolean;
    defaultChecked?: boolean;
    /** Track and thumb geometry from `switchRecipe.sizes`. */
    size?: SwitchSize;
    onCheckedChange?: (checked: boolean) => void;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare const Switch: import("react").ForwardRefExoticComponent<Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "onChange" | "role"> & Readonly<{
    label: ReactNode;
    /** Supporting copy is described separately from the stable accessible name. */
    description?: ReactNode;
    presentation?: SwitchPresentation;
    /** Hide repeated row copy visually while preserving the switch's accessible name. */
    labelVisibility?: "visible" | "hidden";
    checked?: boolean;
    defaultChecked?: boolean;
    /** Track and thumb geometry from `switchRecipe.sizes`. */
    size?: SwitchSize;
    onCheckedChange?: (checked: boolean) => void;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & RefAttributes<HTMLButtonElement>>;
export type SegmentedControlItem = Readonly<{
    value: string;
    label: ReactNode;
    /** Full spoken name when the visible label is abbreviated. */
    accessibilityLabel?: string;
    disabled?: boolean;
}>;
export type SegmentedControlProps = Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "defaultValue" | "onChange" | "value"> & Readonly<{
    label: string;
    items: readonly SegmentedControlItem[];
    /**
     * Controlled `null` selects nothing, for `pills` only: a filter that pages its options (a decade of seasons) shows no pill
     * while the chosen value is on another page. Connected/text switches always show the current view (2026-11-04).
     */
    value?: string | null;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    size?: SegmentedControlSize;
    presentation?: "connected" | "pills" | "text";
    /** Opaque primary/onPrimary selection, independent of presentation geometry. */
    selectionTone?: "neutral" | "brand";
    textEmphasis?: "regular" | "strong";
    /** Move only the selection artwork; radio semantics and hit targets stay fixed. */
    selectionMotion?: "none" | "slide";
    overflow?: "wrap" | "scroll";
    actions?: ReactNode;
    name?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Without options only the row's `actions` remain, as Tabs. */
export declare const SegmentedControl: import("react").ForwardRefExoticComponent<Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "value" | "defaultValue" | "onChange"> & Readonly<{
    label: string;
    items: readonly SegmentedControlItem[];
    /**
     * Controlled `null` selects nothing, for `pills` only: a filter that pages its options (a decade of seasons) shows no pill
     * while the chosen value is on another page. Connected/text switches always show the current view (2026-11-04).
     */
    value?: string | null;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    size?: SegmentedControlSize;
    presentation?: "connected" | "pills" | "text";
    /** Opaque primary/onPrimary selection, independent of presentation geometry. */
    selectionTone?: "neutral" | "brand";
    textEmphasis?: "regular" | "strong";
    /** Move only the selection artwork; radio semantics and hit targets stay fixed. */
    selectionMotion?: "none" | "slide";
    overflow?: "wrap" | "scroll";
    actions?: ReactNode;
    name?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & RefAttributes<HTMLFieldSetElement>>;
//# sourceMappingURL=selection.d.ts.map