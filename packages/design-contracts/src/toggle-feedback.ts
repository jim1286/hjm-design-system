import { motion } from "./foundations.js";
/**
 * `burst` is the one effect that moves, for turning a heart on.
 *
 * `ripple` and `ribbon` are deprecated (2027-01-01): they only change the glyph's state. Use `burst`, or leave `effect`
 * out and pass the product icon.
 */
export type ToggleFeedbackEffect = "ripple" | "ribbon" | "burst";
export type ToggleFeedbackState = Readonly<{ selected: boolean; count: number }>;
/** The product confirms the resulting count; this immutable proposal is pending feedback only. */
export function resolveToggleFeedbackProposal(state: ToggleFeedbackState, selected: boolean): ToggleFeedbackState {
  if (!Number.isSafeInteger(state.count) || state.count < 0 || (state.selected && state.count === 0)) throw new RangeError("Invalid confirmed selection count");
  const count = state.count + Number(selected) - Number(state.selected);
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError("Invalid proposed selection count");
  return Object.freeze({ selected, count });
}
export const toggleFeedbackRecipe = { duration: motion.slow, glyphSize: 24, effectSize: 40 } as const;
/** Lucide icon (kebab-case) each effect's default glyph shows; the renderer draws it, HJM draws no artwork (2026-11-05). */
export const toggleFeedbackLucideNames: Readonly<Record<ToggleFeedbackEffect, string>> = {
  ripple: "bell",
  ribbon: "bookmark",
  burst: "heart",
};
/** Host geometry only, never product state or a timer-driven counter. p=1 clears every transient. */
export function resolveToggleFeedbackFrame(effect: ToggleFeedbackEffect, progress: number) {
  if (!Object.hasOwn(toggleFeedbackLucideNames, effect)) throw new TypeError("Unknown toggle feedback effect");
  if (!Number.isFinite(progress)) throw new TypeError("Feedback progress must be finite");
  const p = Math.min(1, Math.max(0, progress)), opacity = 1 - p;
  const rays = Array.from({ length: 8 }, (_, index) => {
    const a = index * Math.PI / 4, inner = 9 + 7 * p, outer = 12 + 7 * p;
    return `M${20 + Math.cos(a) * inner} ${20 + Math.sin(a) * inner}L${20 + Math.cos(a) * outer} ${20 + Math.sin(a) * outer}`;
  }).join(" ");
  const pulse = p === 1 ? 0 : Math.sin(Math.PI * p);
  const moves = effect === "burst";
  return Object.freeze({ radius: 2 + p * 16, opacity: moves ? opacity : 0, rays, translateY: 0, scale: moves ? 1 + .12 * pulse : 1 });
}
