import { type ProportionBarDescriptor, type ProportionBarSize, type ProportionSegment } from "@hjmds/design-contracts/components/proportion-bar";
import type { ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { ProportionBarSize, ProportionSegment } from "@hjmds/design-contracts/components/proportion-bar";
export type ProportionBarProps = ProportionBarDescriptor & Readonly<{
    size?: ProportionBarSize;
    /** `inline` names every part under the bar; `none` when the product already shows them. Colour alone never names a part. */
    legend?: "inline" | "none";
    /** Hairline around the bar, for product colours that can match the ground (a white team colour). */
    outlined?: boolean;
    /** A decorative glyph on each segment of a `large` bar, drawn only where the segment is wide enough. */
    renderContent?: (segment: ProportionSegment, appearance: Readonly<{
        color: string;
        size: number;
    }>) => ReactNode;
    className?: string;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** One total split into named parts. The whole component is one image to assistive tech, named by all its parts. */
export declare function ProportionBar({ label, segments, emptyLabel, size, legend, outlined, renderContent, className, layoutStyle }: ProportionBarProps): import("react").JSX.Element;
//# sourceMappingURL=proportion-bar.d.ts.map