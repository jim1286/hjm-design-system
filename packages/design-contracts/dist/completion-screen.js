// CompletionScreen (beta, 2026-12-23 redesign): the last screen of a flow — one outcome, the next action at the thumb. Diairy's
// release screen placed Result in its own container; Result alone draws its buttons under the text, so the main action
// landed at a different height on every flow.
import { resolveResultDescriptor } from "./result.js";
export const completionScreenRecipe = {
    defaults: { status: "success" },
    /** Outcome to the product's own summary under it. */
    gap: "xl",
};
export function validateCompletionScreen(descriptor) {
    resolveResultDescriptor(descriptor);
}
//# sourceMappingURL=completion-screen.js.map