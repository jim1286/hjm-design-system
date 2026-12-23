import { listMotionRecipe, resolveListMotionCrossing, resolveListMotionLines, resolveListMotionMoved, type ListMotionChange, type ListMotionCrossing } from "@hjmds/design-contracts/components/list-motion";

type Box = Readonly<{ y: number; height: number }>;
const bottom = (box: Box) => box.y + box.height;

/**
 * Where a change leaves the remaining rows, worked out from the places they had before it, so the very commit that changes
 * the rows can already draw them where they were. `shifts` is old place minus new place by row id; `hold` is the height
 * the list gives up. Null when a row was never measured: the change then shows at once.
 */
export function predictShifts(change: ListMotionChange, previous: readonly string[], next: readonly string[], places: ReadonlyMap<string, Box>): Readonly<{ shifts: ReadonlyMap<string, number>; hold: number }> | null {
  if (change.kind === "none") return null;
  const boxes: Box[] = [];
  for (const id of previous) {
    const box = places.get(id);
    if (!box) return null;
    boxes.push(box);
  }
  const spacing = (index: number) => boxes[index + 1] ? boxes[index + 1]!.y - bottom(boxes[index]!) : 0;
  const shifts = new Map<string, number>();
  if (change.kind === "remove") {
    const removed = boxes[change.index]!, following = boxes[change.index + 1], preceding = boxes[change.index - 1];
    const slot = following ? following.y - removed.y : preceding ? bottom(removed) - bottom(preceding) : removed.height;
    for (const id of previous.slice(change.index + 1)) shifts.set(id, slot);
    return { shifts, hold: slot };
  }
  if (change.kind === "insert") {
    // The new row's height is unknown until it is laid out, so it enters with none and adds only the space between rows.
    const added = spacing(Math.min(Math.max(change.index - 1, 0), previous.length - 1));
    if (added !== 0) for (const id of previous.slice(change.index)) shifts.set(id, -added);
    return { shifts, hold: 0 };
  }
  let y = boxes[0]!.y;
  next.forEach((id, index) => {
    const box = places.get(id)!;
    if (box.y !== y) shifts.set(id, box.y - y);
    y += box.height + spacing(index);
  });
  return { shifts, hold: 0 };
}

/** The line above one row in one change: how far it starts from its new place, and the part of the way it is hidden for. */
export type LineMove = Readonly<{ distance: number; hidden: readonly [from: number, to: number] | null }>;

/** The line above each row of the new order (none above the first), once it is known how far the rows are shifted. */
export function predictLines(change: ListMotionChange, previous: readonly string[], next: readonly string[], places: ReadonlyMap<string, Box>, shifts: ReadonlyMap<string, number>): readonly (LineMove | null)[] {
  return resolveListMotionLines(change, previous, next).map((line, index) => {
    if (!line) return null;
    const id = next[index]!, row = places.get(id), from = line.from === null ? row : places.get(previous[line.from]!);
    const distance = row && from ? from.y - row.y + (shifts.get(id) ?? 0) : 0;
    return { distance: Math.abs(distance) < 1 ? 0 : distance, hidden: line.hidden };
  });
}

/** The row that is drawn over the others in a reorder, and when each row it passes fades. */
export function predictCrossings(previous: readonly string[], next: readonly string[], handled: string | null, places: ReadonlyMap<string, Box>, shifts: ReadonlyMap<string, number>): Readonly<{ moved: string | null; crossings: ReadonlyMap<string, ListMotionCrossing> }> {
  const moved = resolveListMotionMoved(previous, next, handled);
  const travel = (id: string) => { const { y, height } = places.get(id)!; return { from: y, to: y - (shifts.get(id) ?? 0), height }; };
  const crossings = new Map<string, ListMotionCrossing>();
  for (const id of next) {
    const crossing = id === moved ? null : resolveListMotionCrossing(moved === null ? null : travel(moved), travel(id));
    if (crossing) crossings.set(id, crossing);
  }
  return { moved, crossings };
}

/** The ink of a passed row when that part of the way is behind it. */
export function inkAt([start, faded, returning, end]: ListMotionCrossing, way: number): number {
  const { opacity } = listMotionRecipe.passed;
  if (way <= start || way >= end) return 1;
  if (way < faded) return 1 - (1 - opacity) * (way - start) / (faded - start);
  return way <= returning ? opacity : opacity + (1 - opacity) * (way - returning) / (end - returning);
}
