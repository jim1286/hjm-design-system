import { type ReactNode } from "react";
import { type AspectRatioValue } from "@hjmds/design-contracts/components/aspect-ratio";
import { type FlipCardAxis, type FlipCardFace, type FlipCardSizing } from "@hjmds/design-contracts/components/flip-card";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type SurfaceTone } from "./primitives.js";
export type { FlipCardAxis, FlipCardFace, FlipCardSizing };
/**
 * FlipCard (beta): a card with two faces that turns over when pressed (flashcards, quiz answers). Controlled: the
 * product owns `face`. Both faces stay mounted so their state survives a turn; the hidden one takes no touches and is
 * not read. Under reduced motion the faces swap by opacity without turning. Information cards whose detail is long or
 * reached by buttons keep the "앞면과 상세 정보 전환" composition (Card + ContentTransition) instead.
 */
export type FlipCardProps = Readonly<{
    face: FlipCardFace;
    onFaceChange: (face: FlipCardFace) => void;
    front: ReactNode;
    back: ReactNode;
    /** Accessible name of the card ("Word 3 of 20"). */
    label: string;
    /** Name of each face ("Question", "Answer"): the accessible value, announced when the face changes. */
    faceLabels: Readonly<{
        front: string;
        back: string;
    }>;
    /** Accessibility hint of the press ("Double tap to show the answer"). Required with `pressToFlip`. */
    flipHint?: string;
    /**
     * The whole card is the press target (default). Set `false` when a face holds its own buttons or inputs; a button
     * outside the card then changes `face`, and each face's content is read and reached as it is.
     */
    pressToFlip?: boolean;
    /** `horizontal` turns about the vertical axis (rotateY), `vertical` about the horizontal axis (rotateX). */
    axis?: FlipCardAxis;
    /** `tallest`: both faces take the taller face's height, so nothing below moves on a turn. `ratio`: fixed aspect ratio. */
    sizing?: FlipCardSizing;
    /** Width ÷ height, required with `sizing="ratio"`. */
    aspectRatio?: AspectRatioValue;
    /** Surface tone of both faces. Drawn flat: a turning shadow would distort, so no elevation is applied. */
    tone?: SurfaceTone;
    disabled?: boolean;
    /** `false` while the screen is out of focus: presses are ignored and a running turn settles. */
    active?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function FlipCard({ face, onFaceChange, front, back, label, faceLabels, flipHint, pressToFlip, axis, sizing, aspectRatio, tone, disabled, active, layoutStyle, }: FlipCardProps): import("react").JSX.Element;
//# sourceMappingURL=flip-card.d.ts.map