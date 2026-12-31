import { type ReactNode } from "react";
import { type ScratchRevealTone } from "@hjmds/design-contracts/components/scratch-reveal";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { ScratchRevealTone };
export type ScratchRevealProps = Readonly<{
    /** What is under the cover. It gives the size. Not touched and not read while covered. */
    children: ReactNode;
    /** One short line on the cover ("긁어 보세요"). */
    label: string;
    /** `false`: covered. Back to `false` puts a whole cover on again. */
    revealed: boolean;
    /** Enough is scratched, once a cover, or a screen reader opened it. Set `revealed` to `true`. */
    onReveal: () => void;
    /** Share of the cover to scratch, above 0 and at most 1. Default 0.5. */
    revealAt?: number;
    /** Default `"brand"`. */
    tone?: ScratchRevealTone;
    /** Accessible name of the cover, a button that opens it without scratching. Default `label`. */
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** Default `false`. */
    disabled?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * ScratchReveal (beta): a cover rubbed off with a finger to see what is under it. Controlled: the product owns `revealed`.
 * Once enough is gone it asks once, and the rest fades away. For a press that turns a card over use FlipCard.
 */
export declare function ScratchReveal({ children, label, revealed, onReveal, revealAt, tone, accessibilityLabel, accessibilityHint, disabled, layoutStyle }: ScratchRevealProps): import("react").JSX.Element;
//# sourceMappingURL=scratch-reveal.d.ts.map