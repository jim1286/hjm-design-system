import { type ColorValue } from "react-native";
import { type ProgressRingProps } from "./progress-ring.js";
/**
 * True when the value already comes from a continuous gesture (ScrollProgress): easing towards each scroll event would
 * trail the finger, so the fill is drawn at the value it is given.
 */
export declare const ProgressFollowsSource: import("react").Context<boolean>;
export declare function ProgressBarFill({ fraction, color, height, radius }: Readonly<{
    fraction: number;
    color: ColorValue;
    height: number;
    radius: number;
}>): import("react").JSX.Element;
/** One moving edge runs through the units in order, instead of every changed unit filling at once. */
export declare function ProgressSegmentFills({ fraction, count, color, trackColor, height, radius }: Readonly<{
    fraction: number;
    count: number;
    color: ColorValue;
    trackColor: ColorValue;
    height: number;
    radius: number;
}>): import("react").JSX.Element[];
export declare function ProgressRingFill({ fraction, ...ring }: Omit<ProgressRingProps, "driver">): import("react").JSX.Element;
//# sourceMappingURL=progress-fill.d.ts.map