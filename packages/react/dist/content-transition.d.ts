import { type ContentTransitionPreset, type StampTransitionOptions } from "@hjmds/design-contracts/content-transition";
import { type ReactNode, type RefObject } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ContentTransitionProps = {
    /** `stamp` comes down on its place and stops dead; only for a moment the product confirms, never a profile's default. */
    preset?: ContentTransitionPreset | "stamp";
    travelDirection?: "forward" | "backward";
    /** `preset="stamp"` only. */
    stamp?: StampTransitionOptions;
    /** `preset="stamp"` only: it touches the page, once a stamp. At once when it does not animate. */
    onLand?: () => void;
    stateKey: string;
    children: ReactNode;
    motion?: "system" | "none";
    /** Opt-in measured height transition; never renders a second interactive panel. */
    animateHeight?: boolean;
    /** Animate newly inserted content without changing its stable key or delaying its data. */
    enterOnMount?: boolean;
    /** Layout belongs to the stable outer frame, not the keyed panel. */
    layoutStyle?: HjmCompositionStyleProp;
    /** Host chooses a meaningful focus destination, e.g. the new panel heading. */
    focusTarget?: RefObject<HTMLElement | null>;
};
/** Motion Primitives' keyed transition pattern, adapted to HJM's single active subtree.
 * No exiting interactive copy: it would duplicate fields and focus targets. See THIRD_PARTY_NOTICES. */
export declare function ContentTransition({ stateKey, children, motion: preference, preset: suppliedPreset, travelDirection, focusTarget, animateHeight, enterOnMount, layoutStyle, stamp, onLand }: ContentTransitionProps): import("react").JSX.Element;
export type TextTransitionProps = {
    preset?: ContentTransitionPreset;
    text: string;
    motion?: "system" | "none";
    layoutStyle?: HjmCompositionStyleProp;
};
/** Whole-text fade preserves graphemes, text wrapping, selection and a single spoken value. */
export declare function TextTransition({ text, motion: preference, preset, layoutStyle }: TextTransitionProps): import("react").JSX.Element;
export { EnterStagger, type EnterStaggerProps } from "./enter-stagger.js";
export { IconTransition, type IconTransitionProps } from "./icon-transition.js";
//# sourceMappingURL=content-transition.d.ts.map