// RefreshingContent (beta, 2026-12-23 redesign): content that stays readable while newer data is on its way. Spint dimmed
// its map results by hand; CompositionLayout keeps content under a failure `notice` but has no "still loading" look, and
// its `loading` state replaces the content.
import { motion, skeletonMotion } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

export const refreshingContentRecipe = {
  /** Lighter than settled content, still readable: people keep using it while it refreshes. */
  opacity: 0.5,
  // Same wait as a skeleton: a reply that is already here must not make the content blink.
  delay: skeletonMotion.showDelay,
  duration: motion.fast,
  easing: "standard",
  asOf: { color: semanticColors.content.secondary, textVariant: "caption" },
  gap: "xs",
} as const;

export function validateRefreshingContent({ refreshingLabel, asOf }: Readonly<{ refreshingLabel: string; asOf?: string | undefined }>): void {
  if (!refreshingLabel.trim()) throw new TypeError("RefreshingContent refreshingLabel must not be empty");
  if (asOf !== undefined && !asOf.trim()) throw new TypeError("RefreshingContent asOf must not be empty");
}
