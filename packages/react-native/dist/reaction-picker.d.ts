import { type ReactionMoreOptions, type ReactionOption } from "@hjmds/design-contracts/reactions";
export type ReactionPickerProps = Readonly<{
    label: string;
    options: readonly ReactionOption[];
    value: string | null;
    onValueChange: (value: string | null) => void;
    disabled?: boolean;
    layout?: "wrap" | "strip"; /** The rest of the choices behind +: `options` unfold in place; `onPress` opens the product's own picker, whose choice may then be a `value` outside `options`. */
    more?: ReactionMoreOptions | ReactionMoreAction;
}>;
export type ReactionMoreAction = Readonly<{
    label: string;
    onPress(): void;
}>;
export declare function ReactionPicker({ label, options, onValueChange, disabled, layout, more: moreProp, value: valueProp }: ReactionPickerProps): import("react").JSX.Element;
//# sourceMappingURL=reaction-picker.d.ts.map