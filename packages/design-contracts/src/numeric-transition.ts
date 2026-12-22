// AnimatedStatistic's digit motion on Native (2026-12-23 redesign). Web already moves only the changed digits (NumberFlow);
// Native replaced the whole number, so a one-digit change made the full value jump.
import { contentTransitionMotion } from "./content-transition.js";
import { motion } from "./foundations.js";

export const digitTransitionRecipe = {
  distance: contentTransitionMotion.rise,
  duration: motion.normal,
  easing: "standard",
  /**
   * Digits are drawn one by one only while they move, and separate glyphs cannot shrink together the way a fitted hero value
   * does. A longer text may already be shrunk, so it changes at once.
   */
  maxLength: 10,
} as const;

export type DigitTransitionCell = Readonly<{
  /** Counted from the end, so 999 → 1,000 keeps the ones over the ones. */
  place: number;
  previous: string | null;
  current: string | null;
}>;

/** Pairs two formatted numbers from their last character. */
export function resolveDigitTransition(previous: string, current: string): readonly DigitTransitionCell[] {
  const before = [...previous];
  const after = [...current];
  const length = Math.max(before.length, after.length);
  return Array.from({ length }, (_, index) => {
    const place = length - 1 - index;
    return { place, previous: before[before.length - 1 - place] ?? null, current: after[after.length - 1 - place] ?? null };
  });
}

/** Other digit scripts, right-to-left text and exponents do not read digit by digit from the end. */
export function canTransitionDigits(previous: string, current: string): boolean {
  const simple = (text: string) => text.length > 0 && [...text].length <= digitTransitionRecipe.maxLength && /\d/.test(text) && /^[\x20-\x7e\u00a0\u202f\u20a9\u20ac\u00a3\u00a5]+$/.test(text) && !/\dE[-\d]/.test(text);
  return previous !== current && simple(previous) && simple(current);
}
