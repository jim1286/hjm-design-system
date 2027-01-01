import { type FlapTextAppearance, type FlapTextSize } from "@hjmds/design-contracts/components/flap-text";
import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { FlapTextAppearance, FlapTextSize };
export type FlapTextCell = Readonly<{
    char: string;
    index: number;
    width: number;
    height: number;
    fontSize: number;
}>;
export type FlapTextProps = Readonly<{
    /** A few characters: a time, a score, a code. One cell each; a colon stands between leaves. */
    value: string;
    /** Least number of cells. The ones after the value stay blank; a longer value is not cut. */
    length?: number;
    size?: FlapTextSize;
    /** The product's board colors. Without it the board takes the theme's. */
    appearance?: FlapTextAppearance;
    /** Draws the character that falls. The leaf behind it is colored with `appearance`. */
    renderCell?: (cell: FlapTextCell) => ReactNode;
    /** The whole board's name, such as "07:45 departure". Default: the value. */
    accessibilityLabel?: string;
    className?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** FlapText (beta): a split-flap board for a short value that changes now and then. Display only. */
export declare function FlapText({ value, length, size, appearance, renderCell, accessibilityLabel, className, layoutStyle }: FlapTextProps): import("react").JSX.Element;
//# sourceMappingURL=flap-text.d.ts.map