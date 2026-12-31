import { type RangeBarDescriptor } from "@hjmds/design-contracts/components/range-bar";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { RangeBarDomain } from "@hjmds/design-contracts/components/range-bar";
export type RangeBarProps = RangeBarDescriptor & Readonly<{
    className?: string;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** One row's low to high on a scale shared with other rows. Names, values and icons stand beside it in the product's row. */
export declare function RangeBar({ label, domain, low, high, marker, className, layoutStyle }: RangeBarProps): import("react").JSX.Element;
//# sourceMappingURL=range-bar.d.ts.map