// FlipCard (beta, 2026-12-08 HJM extension design §1-3, D2): a card pressed to show its other face — flashcards, quiz
// answers. The composition guide "앞면과 상세 정보 전환" (Card + ContentTransition + buttons) stays for information cards
// whose detail is long or reached by buttons; it avoids a 3D turn because reduced motion and touch/reading of the hidden
// face were unsolved there. FlipCard solves both inside the component: under reduced motion it only swaps opacity, and
// the hidden face is removed from touch and accessibility while both faces stay mounted (their state survives a flip).
import { motion, spring, type spacing } from "./foundations.js";
import { validateAspectRatioValue, type AspectRatioValue } from "./aspect-ratio.js";
import { semanticColors } from "./semantic-colors.js";

export type FlipCardFace = "front" | "back";
export type FlipCardAxis = "horizontal" | "vertical";
export type FlipCardSizing = "tallest" | "ratio";

export const flipCardRecipe = {
  defaults: { axis: "horizontal", sizing: "tallest", pressToFlip: true },
  /** Camera distance of the turn. Without it React Native draws the turn flat (an orthographic squash). */
  perspective: 1000,
  /**
   * One angle drives both faces: the front turns 0→180°, the back 180→360°, and each is opaque only on its own half.
   * Back-face culling (`backfaceVisibility`) is not relied on: its Android behaviour was not verified (design §1-3), and
   * the opacity switch at the half-turn — when the card is edge-on — hides the mirrored side on every platform.
   */
  switchAngle: 90,
  /** Not a release snap but the same rule (§3-2-11): the responsive spring, clamped, so the card never wobbles. */
  spring: spring.responsive,
  /** Reduced motion: no turn, an opacity swap at the micro duration. */
  reducedMotionDuration: motion.fast,
  face: { padding: "md" satisfies keyof typeof spacing },
  /** Pressing shows only the state layer, no scale (§3-2-8). */
  pressed: { overlay: semanticColors.interaction.pressed },
} as const;

/** Resting angle of a face: 0 shows the front, 180 the back. */
export function resolveFlipCardAngle(face: FlipCardFace): 0 | 180 {
  if (face !== "front" && face !== "back") throw new TypeError(`Unsupported FlipCard face: ${String(face)}`);
  return face === "front" ? 0 : 180;
}

/** Rotation and opacity of one face at a card angle (0–180). Renderers interpolate the same mapping. */
export function resolveFlipCardFaceFrame(angle: number, face: FlipCardFace): Readonly<{ rotate: number; opacity: 0 | 1 }> {
  if (!Number.isFinite(angle)) throw new RangeError("FlipCard angle must be finite");
  const clamped = Math.max(0, Math.min(180, angle));
  const frontVisible = clamped < flipCardRecipe.switchAngle;
  return face === "front"
    ? { rotate: clamped, opacity: frontVisible ? 1 : 0 }
    : { rotate: clamped + 180, opacity: frontVisible ? 0 : 1 };
}

export function validateFlipCard(input: Readonly<{
  label: string;
  faceLabels: Readonly<{ front: string; back: string }>;
  pressToFlip: boolean;
  flipHint?: string;
  sizing: FlipCardSizing;
  aspectRatio?: AspectRatioValue;
  axis: FlipCardAxis;
}>): void {
  if (!input.label.trim()) throw new TypeError("FlipCard requires a label");
  if (!input.faceLabels.front.trim() || !input.faceLabels.back.trim()) throw new TypeError("FlipCard requires a name for each face");
  if (input.pressToFlip && !input.flipHint?.trim()) throw new TypeError("FlipCard pressToFlip requires a flipHint");
  if (input.axis !== "horizontal" && input.axis !== "vertical") throw new TypeError(`Unsupported FlipCard axis: ${String(input.axis)}`);
  if (input.sizing === "ratio") {
    if (input.aspectRatio === undefined) throw new TypeError("FlipCard sizing=\"ratio\" requires an aspectRatio");
    validateAspectRatioValue(input.aspectRatio);
  } else if (input.sizing !== "tallest") throw new TypeError(`Unsupported FlipCard sizing: ${String(input.sizing)}`);
}
