import { type ContentTransitionPreset } from "@hjmds/design-contracts/content-transition";
import { type ReactNode } from "react";
import { spacing } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ContentTransitionProps = {
    preset?: ContentTransitionPreset;
    travelDirection?: "forward" | "backward";
    stateKey: string;
    children: ReactNode;
    motion?: "system" | "none";
    animateHeight?: boolean;
    enterOnMount?: boolean;
};
export declare function ContentTransition({ stateKey, children, motion: preference, preset: suppliedPreset, travelDirection, animateHeight, enterOnMount }: ContentTransitionProps): import("react").JSX.Element;
export declare function TextTransition({ text, motion: preference, preset }: {
    preset?: ContentTransitionPreset;
    text: string;
    motion?: "system" | "none";
}): import("react").JSX.Element;
export type EnterStaggerProps = Readonly<{
    children: ReactNode;
    /** `none` shows the children at once. */
    motion?: "system" | "none";
    /**
     * Space between the sections (a spacing token). The group wraps each child in its own box, so the product cannot
     * space them itself, and `layoutStyle` carries no gap (the recipe owns rhythm).
     */
    gap?: keyof typeof spacing;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Screen sections entering in order, once, when the group mounts: each direct child fades in and rises
 * `stagger.distance` over `motion.normal` with the enter curve, `stagger.step` ms after the previous, the delay capped at
 * the `stagger.maxSteps`-th child. Children added or re-rendered later appear without motion: a list row, content that
 * scrolls in or a tab revisited must not replay it (motion.md frequency rule). Reduced motion fades all children
 * together without travel; an inactive app shows the end state. No blur on Native: RN's `filter` blur is Android-only.
 */
export declare function EnterStagger({ children, motion: preference, gap, layoutStyle }: EnterStaggerProps): import("react").JSX.Element;
export type IconTransitionProps = Readonly<{
    /** The state the glyph shows ("copy" → "copied"); a new key swaps the glyph. */
    stateKey: string;
    children: ReactNode;
    motion?: "system" | "none";
}>;
/**
 * A glyph swapped when its state changes (copy → check, play ↔ pause): inside a box the size of the current glyph, the
 * old one fades and shrinks to `contentTransitionMotion.icon` while the new one fades and grows from it, both over
 * `motion.fast`. Unlike ContentTransition the old glyph stays for those 120ms: a glyph is not a press target and is
 * hidden from assistive tech (the button's label names it), so the reasons ContentTransition keeps no exit copy do not
 * apply. Reduced motion swaps at once. The product decides when to swap back through `stateKey`.
 */
export declare function IconTransition({ stateKey, children, motion: preference }: IconTransitionProps): import("react").JSX.Element;
//# sourceMappingURL=content-transition.d.ts.map