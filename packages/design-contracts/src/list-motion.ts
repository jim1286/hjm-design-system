// ListMotion (beta, 2026-12-23 redesign, own subpath): a short list whose rows slide to their new places after one row is
// added, removed or moved (yajalal's lineup, choose-window's saved places). SortableCollection owns dragging; a long list
// belongs to VirtualList and does not move.
import { motion, spacing } from "./foundations.js";

export type ListMotionChange =
  | Readonly<{ kind: "none" }>
  | Readonly<{ kind: "insert"; id: string; index: number }>
  | Readonly<{ kind: "remove"; id: string; index: number }>
  | Readonly<{ kind: "move" }>;

export const listMotionRecipe = {
  /** Beyond this the rows that move are mostly off screen and measuring them costs more than the motion tells. */
  maxItems: 30,
  move: { duration: motion.normal, easing: "standard" },
  insert: { duration: motion.normal, easing: "enter", distance: spacing.xs },
  /** The row fades first and the rows under it close the gap once it is gone. */
  remove: { duration: motion.fast, easing: "exit", closeDelay: motion.fast },
} as const;

/**
 * What changed between two orders. Only a single added or removed row, or the same rows in another order, is a change worth
 * following; a first load, a filter or a refetch that swaps several rows appears at once.
 */
export function resolveListMotionChange(previous: readonly string[], next: readonly string[]): ListMotionChange {
  if (new Set(next).size !== next.length) throw new TypeError("ListMotion ids must be unique");
  if (Math.max(previous.length, next.length) > listMotionRecipe.maxItems) return { kind: "none" };
  const without = (ids: readonly string[], index: number) => [...ids.slice(0, index), ...ids.slice(index + 1)];
  const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, index) => id === b[index]);
  // An empty list's first row is a load as often as an addition, so it is not animated.
  if (next.length === previous.length + 1 && previous.length > 0) {
    const index = next.findIndex((id, at) => id !== previous[at]);
    return same(without(next, index), previous) ? { kind: "insert", id: next[index]!, index } : { kind: "none" };
  }
  if (next.length === previous.length - 1) {
    const index = previous.findIndex((id, at) => id !== next[at]);
    return same(without(previous, index), next) ? { kind: "remove", id: previous[index]!, index } : { kind: "none" };
  }
  if (next.length === previous.length && !same(previous, next)) {
    const known = new Set(previous);
    return next.every((id) => known.has(id)) ? { kind: "move" } : { kind: "none" };
  }
  return { kind: "none" };
}
