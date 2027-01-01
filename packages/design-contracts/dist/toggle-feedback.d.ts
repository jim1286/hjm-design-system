/**
 * `burst` is the one effect that moves, for turning a heart on.
 *
 * `ripple` and `ribbon` are deprecated (2027-01-01): they only change the glyph's state. Use `burst`, or leave `effect`
 * out and pass the product icon.
 */
export type ToggleFeedbackEffect = "ripple" | "ribbon" | "burst";
export type ToggleFeedbackState = Readonly<{
    selected: boolean;
    count: number;
}>;
/** The product confirms the resulting count; this immutable proposal is pending feedback only. */
export declare function resolveToggleFeedbackProposal(state: ToggleFeedbackState, selected: boolean): ToggleFeedbackState;
export declare const toggleFeedbackRecipe: {
    readonly duration: 320;
    readonly glyphSize: 24;
    readonly effectSize: 40;
};
/** Lucide icon (kebab-case) each effect's default glyph shows; the renderer draws it, HJM draws no artwork (2026-11-05). */
export declare const toggleFeedbackLucideNames: Readonly<Record<ToggleFeedbackEffect, string>>;
/** Host geometry only, never product state or a timer-driven counter. p=1 clears every transient. */
export declare function resolveToggleFeedbackFrame(effect: ToggleFeedbackEffect, progress: number): Readonly<{
    radius: number;
    opacity: number;
    rays: string;
    translateY: 0;
    scale: number;
}>;
//# sourceMappingURL=toggle-feedback.d.ts.map