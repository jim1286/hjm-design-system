import type { TextVariant } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type TextProps } from "./primitives.js";
export type MarqueeTextProps = Pick<TextProps, "tone" | "emphasis"> & Readonly<{
    /** Plain text. Line breaks are drawn as spaces. */
    children: string;
    variant?: TextVariant;
    /** dp a second. */
    speed?: number;
    /** Passes again and again. By default the line passes once and then stands with an ellipsis. */
    loop?: boolean;
    /** True holds the line still with an ellipsis: a pause button, a screen or row nobody sees. */
    paused?: boolean;
    /** Spoken instead of the text. */
    accessibilityLabel?: string;
    layoutStyle?: HjmCompositionStyleProp;
    testID?: string;
}>;
/**
 * MarqueeText (beta): a line that does not fit passes slowly, once unless `loop` (2027-01-01: text that never stops pulls
 * the eye from the rest of the screen); one that fits stands. With reduced motion it stands with an ellipsis. A screen
 * reader hears it once, whole.
 */
export declare function MarqueeText({ children, variant, tone, emphasis, speed, loop, paused, accessibilityLabel, layoutStyle, testID }: MarqueeTextProps): import("react").JSX.Element;
//# sourceMappingURL=marquee-text.d.ts.map