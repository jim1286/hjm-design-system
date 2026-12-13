import { type AspectRatioValue } from "./aspect-ratio.js";
export type FlipCardFace = "front" | "back";
export type FlipCardAxis = "horizontal" | "vertical";
export type FlipCardSizing = "tallest" | "ratio";
export declare const flipCardRecipe: {
    readonly defaults: {
        readonly axis: "horizontal";
        readonly sizing: "tallest";
        readonly pressToFlip: true;
    };
    /** Camera distance of the turn. Without it React Native draws the turn flat (an orthographic squash). */
    readonly perspective: 1000;
    /**
     * One angle drives both faces: the front turns 0→180°, the back 180→360°, and each is opaque only on its own half.
     * Back-face culling (`backfaceVisibility`) is not relied on: its Android behaviour was not verified (design §1-3), and
     * the opacity switch at the half-turn — when the card is edge-on — hides the mirrored side on every platform.
     */
    readonly switchAngle: 90;
    /** Not a release snap but the same rule (§3-2-11): the responsive spring, clamped, so the card never wobbles. */
    readonly spring: {
        readonly stiffness: 760;
        readonly damping: 52;
        readonly mass: 1;
    };
    /** Reduced motion: no turn, an opacity swap at the micro duration. */
    readonly reducedMotionDuration: 120;
    readonly face: {
        readonly padding: "md";
    };
    /** Pressing shows only the state layer, no scale (§3-2-8). */
    readonly pressed: {
        readonly overlay: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
};
/** Resting angle of a face: 0 shows the front, 180 the back. */
export declare function resolveFlipCardAngle(face: FlipCardFace): 0 | 180;
/** Rotation and opacity of one face at a card angle (0–180). Renderers interpolate the same mapping. */
export declare function resolveFlipCardFaceFrame(angle: number, face: FlipCardFace): Readonly<{
    rotate: number;
    opacity: 0 | 1;
}>;
export declare function validateFlipCard(input: Readonly<{
    label: string;
    faceLabels: Readonly<{
        front: string;
        back: string;
    }>;
    pressToFlip: boolean;
    flipHint?: string;
    sizing: FlipCardSizing;
    aspectRatio?: AspectRatioValue;
    axis: FlipCardAxis;
}>): void;
//# sourceMappingURL=flip-card.d.ts.map