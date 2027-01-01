import { spacing } from "@hjmds/design-contracts/foundations";
import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type EnterStaggerProps = Readonly<{
    children: ReactNode;
    /** `none` shows the children at once. */
    motion?: "system" | "none";
    /** Space between the sections (a spacing token). Each child sits in its own box, so the product cannot space them itself. */
    gap?: keyof typeof spacing;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Screen sections entering in order, once, when the group mounts, as Native's: each direct child fades in and rises
 * `stagger.distance`, `stagger.step` ms after the previous, the delay capped at the `stagger.maxSteps`-th. Children added
 * or re-rendered later appear without motion. Reduced motion fades all together. CSS keyframes, so a server-rendered page
 * shows its sections, and plays them, before or without JavaScript.
 */
export declare function EnterStagger({ children, motion: preference, gap, layoutStyle }: EnterStaggerProps): import("react").JSX.Element;
//# sourceMappingURL=enter-stagger.d.ts.map