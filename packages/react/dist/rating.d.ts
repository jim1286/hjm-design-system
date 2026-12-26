import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type RatingDescriptor, type RatingSize, type RatingValueLabelVisibility } from "@hjmds/design-contracts/reference-controls";
export type { RatingSize, RatingValueLabelVisibility };
export type RatingProps = Omit<RatingDescriptor, "size"> & Readonly<{
    /** Product-localized score and unrated text, also used as the radio name. */
    getValueLabel: (value: number | null) => string;
    disabled?: boolean;
    layoutStyle?: HjmCompositionStyleProp;
    clearLabel?: string;
    name?: string;
    /**
     * `hidden`: no value text beside (read-only) or under (input) the stars, for a row or screen that already shows the
     * score. The accessible name still carries it (`label: value`; an input's radios announce their own scores).
     */
    valueLabelVisibility?: RatingValueLabelVisibility;
}> & (Readonly<{
    readOnly: true;
    onValueChange?: never; /** `small`: the 14px row size. Read-only only. */
    size?: RatingSize;
}> | Readonly<{
    readOnly?: false;
    onValueChange: (value: number | null) => void;
    size?: "medium";
}>);
/** Controlled score input, with a distinct non-interactive average representation. */
export declare function Rating(props: RatingProps): import("react").JSX.Element;
//# sourceMappingURL=rating.d.ts.map