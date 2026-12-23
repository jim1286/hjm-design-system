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
  /** What a row passed by the moved one fades to while their boxes meet: at equal ink neither could be read. */
  passed: { opacity: 0.16 },
  /** A line that rows pass is gone between these parts of a way one row long, so it never runs through their text. */
  separator: { out: 0.15, in: 0.85 },
  /** The delay is what the row that stood there needs to clear the new one's text. */
  insert: { duration: motion.normal, delay: 40, easing: "enter", distance: spacing.xs },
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

/**
 * The one row that was moved past the others, or null when the new order takes more than one move. Two neighbours that
 * swapped look the same whichever was moved: the row last pressed or focused (`handled`) tells, otherwise the one going up.
 */
export function resolveListMotionMoved(previous: readonly string[], next: readonly string[], handled: string | null): string | null {
  const first = next.findIndex((id, at) => id !== previous[at]);
  if (first < 0) return null;
  const without = (ids: readonly string[], moved: string) => ids.filter((id) => id !== moved).join("\u0000");
  const candidates = [next[first]!, previous[first]!].filter((id) => without(previous, id) === without(next, id));
  return candidates.find((id) => id === handled) ?? candidates[0] ?? null;
}

type ListMotionTravel = Readonly<{ from: number; to: number; height: number }>;
/** Parts of the way (0 to 1, after easing) at which a passed row starts to fade, is faded, comes back and is whole again. */
export type ListMotionCrossing = readonly [start: number, faded: number, returning: number, end: number];

/** When the moved row passes another, or null when they never meet. Without a moved row, any row on its way fades. */
export function resolveListMotionCrossing(moved: ListMotionTravel | null, row: ListMotionTravel): ListMotionCrossing | null {
  if (!moved) return row.from === row.to ? null : [0, 0.25, 0.75, 1];
  const before = moved.from - row.from, after = moved.to - row.to;
  if (before * after >= 0) return null;
  const travel = Math.abs(before - after), at = Math.abs(before) / travel;
  // The boxes meet while the upper one of the two reaches past the top of the lower one; the text is inside the inner half.
  const ahead = (before > 0 ? row.height : moved.height) / travel, behind = (before > 0 ? moved.height : row.height) / travel;
  return [Math.max(0, at - ahead), Math.max(0, at - ahead / 2), Math.min(1, at + behind / 2), Math.min(1, at + behind)];
}

/** `from` is the line's index in the old order, null for a new line. `hidden` is the part of the way it is not shown for. */
export type ListMotionLine = Readonly<{ from: number | null; hidden: readonly [from: number, to: number] | null }>;

/** For every row after the first, by index: which old line the one above it goes on from, and whether rows pass it. */
export function resolveListMotionLines(change: ListMotionChange, previous: readonly string[], next: readonly string[]): readonly (ListMotionLine | null)[] {
  const { out, in: back } = listMotionRecipe.separator;
  const first = next.findIndex((id, at) => id !== previous[at]);
  const last = next.reduce((found, id, at) => id === previous[at] ? found : at, first);
  return next.map((_, index) => {
    if (index === 0) return null;
    if (change.kind === "insert") {
      // Two lines where there was one: the upper stays, and the one below the new row comes in once the rows have parted.
      const isNew = index === change.index + 1 || index === previous.length && index === change.index;
      return isNew ? { from: null, hidden: [0, back] } : { from: index > change.index ? index - 1 : index, hidden: null };
    }
    if (change.kind === "remove") return { from: index > change.index ? index + 1 : index, hidden: null };
    // The line above the topmost moved row bounds them all and nothing passes it.
    // A row that comes further is faster, so it reaches a line earlier and leaves it later.
    return { from: index, hidden: change.kind === "move" && index > first && index <= last ? [out / (last - first), 1 - (1 - back) / (last - first)] : null };
  });
}
