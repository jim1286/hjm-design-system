import type { TextVariant } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type TextProps } from "./primitives.js";
export type MarqueeTextProps = Pick<TextProps, "tone" | "emphasis"> & Readonly<{
    /** Plain text. Line breaks are drawn as spaces. */
    children: string;
    variant?: TextVariant;
    /** dp a second. */
    speed?: number;
    /** True holds the line still with an ellipsis: a pause button, a screen or row nobody sees. */
    paused?: boolean;
    /** Spoken instead of the text. */
    accessibilityLabel?: string;
    layoutStyle?: HjmCompositionStyleProp;
    testID?: string;
}>;
/**
 * MarqueeText (beta): a line that does not fit passes slowly; one that fits stands. With reduced motion it stands with
 * an ellipsis. A screen reader hears it once, whole.
 */
export declare function MarqueeText({ children, variant, tone, emphasis, speed, paused, accessibilityLabel, layoutStyle, testID }: MarqueeTextProps): import("react").JSX.Element;
//# sourceMappingURL=marquee-text.d.ts.map