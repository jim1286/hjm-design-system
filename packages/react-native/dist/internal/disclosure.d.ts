import { type ReactNode } from "react";
import { type ViewProps } from "react-native";
import type { easing } from "@hjmds/design-contracts/foundations";
type DisclosureStep = Readonly<{
    duration: number;
    easing: keyof typeof easing;
}>;
export type DisclosureTransition = Readonly<{
    enter: DisclosureStep;
    exit: DisclosureStep;
}>;
/**
 * The content of one disclosure, opening and closing by its own height. LayoutAnimation did this before and animated
 * whatever else committed in the same frame anywhere in the app. The height is read from the committed layout before
 * paint; where a host cannot answer in time (the old architecture) the content appears at full height at once.
 */
export declare function DisclosurePanel({ open, keepMounted, transition, children, style, ...props }: Readonly<{
    open: boolean;
    keepMounted?: boolean;
    transition: DisclosureTransition;
    children: ReactNode;
}> & Omit<ViewProps, "children">): import("react").JSX.Element | null;
/** One chevron turning from the reading end to down, so the mark keeps its identity while the state changes. */
export declare function DisclosureMark({ open, transition, size, color }: Readonly<{
    open: boolean;
    transition: DisclosureTransition;
    size: number;
    color: string;
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=disclosure.d.ts.map