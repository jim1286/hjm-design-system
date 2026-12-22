// CompletionScreen (beta, 2026-12-23 redesign): the last screen of a flow — one outcome, the next action at the thumb. Diairy's
// release screen placed Result in its own container; Result alone draws its buttons under the text, so the main action
// landed at a different height on every flow.
import { resolveResultDescriptor, type ResultStatus } from "./result.js";

export type CompletionScreenDescriptor = Readonly<{ status: ResultStatus; title: string; description?: string }>;

export const completionScreenRecipe = {
  defaults: { status: "success" as ResultStatus },
  /** Outcome to the product's own summary under it. */
  gap: "xl",
} as const;

export function validateCompletionScreen(descriptor: CompletionScreenDescriptor): void {
  resolveResultDescriptor(descriptor);
}
