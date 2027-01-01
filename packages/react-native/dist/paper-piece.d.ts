import { type ReactNode } from "react";
import { type PaperShape, type PaperTear } from "@hjmds/design-contracts/components/paper-piece";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { PaperShape, PaperTear };
type PaperCommonProps = Readonly<{
    /** What is printed on the paper. It gives the piece its size. */
    children?: ReactNode;
    /** Colour of the paper and of its hairline. Default: the theme's surface and border. */
    fill?: string;
    line?: string;
    /** `none` prints up to the cut edge; the product then keeps clear of the notches, holes or teeth itself. */
    padding?: "default" | "none";
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
type PaperActivationProps = 
/** The whole piece is one button. Its text is read through `label`; commands go to `headAction` and `stubAction`. */
Readonly<{
    onActivate: () => void;
    label: string;
    hint?: string;
}> | Readonly<{
    onActivate?: never;
    label?: never;
    hint?: never;
}>;
type PaperPartsProps = Readonly<{
    shape: "ticket";
    /** Printed across the top, clipped to the paper's corners. */
    head?: ReactNode;
    /** Picture or colour under the head, `headAction` included. */
    headBackdrop?: ReactNode;
    /** A command at the head's end, reached on its own. */
    headAction?: ReactNode;
    /** The part beyond the tear line. Without it the ticket has no notches. */
    stub?: ReactNode;
    /** A command at the stub's end, reached on its own. */
    stubAction?: ReactNode;
    /** Default `horizontal`: the stub is below. `vertical`: at the end side. */
    tear?: PaperTear;
    /** The stub is off. Turning true tears it; a piece mounted torn simply lies there. */
    torn?: boolean;
    /** The moment the stub comes off, once a tear: the product's haptic. */
    onTorn?: () => void;
}> | Readonly<{
    shape: "stamp" | "receipt";
    head?: never;
    headBackdrop?: never;
    headAction?: never;
    stub?: never;
    stubAction?: never;
    tear?: never;
    torn?: never;
    onTorn?: never;
}>;
export type PaperPieceProps = PaperCommonProps & PaperActivationProps & PaperPartsProps;
/**
 * PaperPiece (beta): a ticket with a tear-off stub, a perforated stamp or a toothed receipt. A View border is drawn over its
 * children on iOS, so no child can open a notch in it; one SVG path carries the fill and the hairline instead, and what
 * lies behind shows through the cuts. Nothing casts a shadow, so nothing is clipped. Everything printed is the product's.
 */
export declare function PaperPiece({ children, shape, fill, line, padding, layoutStyle, onActivate, label, hint, head, headBackdrop, headAction, stub, stubAction, tear, torn, onTorn, }: PaperPieceProps): import("react").JSX.Element;
//# sourceMappingURL=paper-piece.d.ts.map