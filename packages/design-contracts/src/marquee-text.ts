// MarqueeText (Native beta, 2026-12-31): one line longer than its box, passing slowly: a track title, a notice.
import { spacing } from "./foundations.js";

export const marqueeTextRecipe = {
  /** dp a second: slow enough to read while it passes. */
  speed: 30,
  /** ms the line stands at its beginning before each pass. */
  pause: 1_500,
  /** dp between the end of the line and the copy that follows it. */
  gap: spacing.xxl,
  /** Room the hidden copy is measured in; a longer line counts as this long. */
  measureWidth: 10_000,
} as const;

export type MarqueePass = Readonly<{ distance: number; duration: number }>;

/** null: the line fits (or nothing is measured yet) and stands still. */
export function resolveMarqueePass(textWidth: number, boxWidth: number, speed: number = marqueeTextRecipe.speed): MarqueePass | null {
  if (!Number.isFinite(speed) || speed <= 0) throw new RangeError("MarqueeText speed must be finite and positive");
  // Half a dp of slack: text measured at its own width must not start moving.
  if (!(textWidth > 0) || !(boxWidth > 0) || textWidth <= boxWidth + 0.5) return null;
  const distance = textWidth + marqueeTextRecipe.gap;
  return { distance, duration: Math.round((distance / speed) * 1_000) };
}
