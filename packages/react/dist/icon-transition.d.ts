import { type ReactNode } from "react";
export type IconTransitionProps = Readonly<{
    /** The state the glyph shows ("copy" → "copied"); a new key swaps the glyph. */
    stateKey: string;
    children: ReactNode;
    motion?: "system" | "none";
}>;
/**
 * A glyph swapped when its state changes (copy → check), as Native's: the old one fades and shrinks to
 * `contentTransitionMotion.icon` in place while the new one grows from it, over `motion.fast`. The glyph is hidden from
 * assistive tech; the button's label names it. Reduced motion swaps at once. CSS only, so a button that uses it does not
 * pull an animation library into its bundle.
 */
export declare function IconTransition({ stateKey, children, motion: preference }: IconTransitionProps): import("react").JSX.Element;
//# sourceMappingURL=icon-transition.d.ts.map