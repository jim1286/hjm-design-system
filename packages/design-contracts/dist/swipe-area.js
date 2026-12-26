export const swipeAreaDirections = ["up", "left", "down", "right"];
/** `distance`: far enough that a tap or a resting finger is not a swipe, short enough to answer before the finger lifts. */
export const swipeAreaRecipe = { distance: 24, gap: "sm" };
/** The direction once the drag is long enough, by its longer side; `null` before that. */
export function resolveSwipeAreaDirection(dx, dy, distance = swipeAreaRecipe.distance) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < distance)
        return null;
    if (Math.abs(dx) > Math.abs(dy))
        return dx > 0 ? "right" : "left";
    return dy > 0 ? "down" : "up";
}
//# sourceMappingURL=swipe-area.js.map