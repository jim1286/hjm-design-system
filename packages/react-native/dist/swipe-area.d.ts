import { type ReactNode } from "react";
import { type SwipeAreaDirection } from "@hjmds/design-contracts/components/swipe-area";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { SwipeAreaDirection };
export type SwipeAreaProps = Readonly<{
    children: ReactNode;
    /** Once a touch, as soon as the finger has gone far enough; the finger need not lift. */
    onSwipe: (direction: SwipeAreaDirection) => void;
    /** Names of the four arrow buttons a screen reader gets, since it cannot swipe the board. */
    directionLabels: Readonly<Record<SwipeAreaDirection, string>>;
    disabled?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * SwipeArea (beta): a board moved by swiping anywhere on it. It owns the touch
 * (internal/owned-touch.tsx), so a scrolling body around it stays still; put display-only content inside. With
 * a screen reader on, four arrow buttons below do the same.
 */
export declare function SwipeArea({ children, onSwipe, directionLabels, disabled, layoutStyle }: SwipeAreaProps): import("react").JSX.Element;
//# sourceMappingURL=swipe-area.d.ts.map