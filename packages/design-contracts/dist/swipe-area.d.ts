/**
 * SwipeArea (2026-12-22 Utilverse parts loop: 2048 was played with arrow keys, or with raw touches a scrolling body took
 * away). Names the direction of a drag over a board; the product moves the pieces.
 */
export type SwipeAreaDirection = "up" | "down" | "left" | "right";
export declare const swipeAreaDirections: readonly ["up", "left", "down", "right"];
/** `distance`: far enough that a tap or a resting finger is not a swipe, short enough to answer before the finger lifts. */
export declare const swipeAreaRecipe: {
    readonly distance: 24;
    readonly gap: "sm";
};
/** The direction once the drag is long enough, by its longer side; `null` before that. */
export declare function resolveSwipeAreaDirection(dx: number, dy: number, distance?: number): SwipeAreaDirection | null;
//# sourceMappingURL=swipe-area.d.ts.map