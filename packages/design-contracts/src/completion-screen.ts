// CompletionScreen (beta, 2026-12-23 redesign): the last screen of a flow — one outcome, the next action at the thumb. Diairy's
// release screen placed Result in its own container; Result alone draws its buttons under the text, so the main action
// landed at a different height on every flow.
import { motion } from "./foundations.js";
import { resolveResultDescriptor, type ResultStatus } from "./result.js";

export type CompletionScreenDescriptor = Readonly<{ status: ResultStatus; title: string; description?: string }>;

export const completionScreenRecipe = {
  defaults: { status: "success" as ResultStatus },
  /** Outcome to the product's own summary under it. */
  gap: "xl",
  /**
   * Once per mount: the icon grows from `iconScale` on the spring while it fades in, then title, description and content
   * rise with `stagger`. A finished flow is rare enough to move for; a plain Result stays still (2027-01-01).
   */
  entrance: { iconScale: 0.8, iconSpring: "expressive", iconFade: motion.fast },
} as const;

export function validateCompletionScreen(descriptor: CompletionScreenDescriptor): void {
  resolveResultDescriptor(descriptor);
}
