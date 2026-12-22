/**
 * SwipeArea (2026-12-22 Utilverse parts loop: 2048 was played with arrow keys, or with raw touches a scrolling body took
 * away). Names the direction of a drag over a board; the product moves the pieces.
 */
export type SwipeAreaDirection = "up" | "down" | "left" | "right";
export const swipeAreaDirections = ["up", "left", "down", "right"] as const satisfies readonly SwipeAreaDirection[];

/** `distance`: far enough that a tap or a resting finger is not a swipe, short enough to answer before the finger lifts. */
export const swipeAreaRecipe = { distance: 24, gap: "sm" } as const;

/** The direction once the drag is long enough, by its longer side; `null` before that. */
export function resolveSwipeAreaDirection(dx: number, dy: number, distance: number = swipeAreaRecipe.distance): SwipeAreaDirection | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < distance) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}
