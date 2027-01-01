import { type ContentTransitionPreset, type StampTransitionOptions } from "@hjmds/design-contracts/content-transition";
import type { TextVariant } from "@hjmds/design-contracts/foundations";
import { type ReactNode } from "react";
import { spacing } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ContentTransitionProps = {
    /** `stamp` comes down on its place and stops dead; only for a moment the product confirms, never a profile's default. */
    preset?: ContentTransitionPreset | "stamp";
    travelDirection?: "forward" | "backward";
    stateKey: string;
    children: ReactNode;
    motion?: "system" | "none";
    animateHeight?: boolean;
    enterOnMount?: boolean;
    /** `preset="stamp"` only. */
    stamp?: StampTransitionOptions;
    /** `preset="stamp"` only: it touches the page, once a stamp — the product's haptic. At once when it does not animate. */
    onLand?: () => void;
};
export declare function ContentTransition({ stateKey, children, motion: preference, preset: suppliedPreset, travelDirection, animateHeight, enterOnMount, stamp, onLand }: ContentTransitionProps): import("react").JSX.Element;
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
export type RevealTextProps = Readonly<{
    /** The result. It is the accessible text from the start: the flicker is hidden from assistive tech. */
    value: string;
    /** Texts flickered through before `value` lands (shuffle them for a varying order). `value` among them is skipped. */
    candidates: readonly string[];
    /** A new key replays the reveal (each draw). The first key shows `value` at once unless `revealOnMount`. */
    revealKey: string;
    revealOnMount?: boolean;
    /** `none` shows `value` at once. */
    motion?: "system" | "none";
    /** HJM Text variant of the flicker and the result; the box is as wide as the widest of them, so nothing reflows. */
    variant?: TextVariant;
    /** `center` for a result centred in its slot; default follows the reading direction. */
    align?: "start" | "center";
    /** Once each reveal lands (at once when it does not animate): the product's haptic or next step. */
    onSettle?: () => void;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * A drawn result revealed in place (2026-12-13 Utilverse round 17): candidate texts flicker, slowing from 40 to 120ms a
 * frame (`revealTextMotion`, `resolveRevealIntervals`), then `value` lands and settles from
 * `contentTransitionMotion.scale` over `motion.fast` with the enter curve. Hidden copies of every text reserve the widest
 * width so the slot never reflows. Assistive tech reads `value` only; announcing it is the product's (as with
 * TextTransition). Reduced motion, `motion="none"` and an inactive app land at once.
 */
export declare function RevealText({ value, candidates, revealKey, revealOnMount, motion: preference, variant, align, onSettle, layoutStyle }: RevealTextProps): import("react").JSX.Element;
//# sourceMappingURL=content-transition.d.ts.map