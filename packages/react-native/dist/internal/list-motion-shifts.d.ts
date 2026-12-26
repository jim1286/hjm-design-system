import { type ListMotionChange, type ListMotionCrossing } from "@hjmds/design-contracts/components/list-motion";
type Box = Readonly<{
    y: number;
    height: number;
}>;
/**
 * Where a change leaves the remaining rows, worked out from the places they had before it, so the very commit that changes
 * the rows can already draw them where they were. `shifts` is old place minus new place by row id; `hold` is the height
 * the list gives up. Null when a row was never measured: the change then shows at once.
 */
export declare function predictShifts(change: ListMotionChange, previous: readonly string[], next: readonly string[], places: ReadonlyMap<string, Box>): Readonly<{
    shifts: ReadonlyMap<string, number>;
    hold: number;
}> | null;
/** The line above one row in one change: how far it starts from its new place, and the part of the way it is hidden for. */
export type LineMove = Readonly<{
    distance: number;
    hidden: readonly [from: number, to: number] | null;
}>;
/** The line above each row of the new order (none above the first), once it is known how far the rows are shifted. */
export declare function predictLines(change: ListMotionChange, previous: readonly string[], next: readonly string[], places: ReadonlyMap<string, Box>, shifts: ReadonlyMap<string, number>): readonly (LineMove | null)[];
/** The row that is drawn over the others in a reorder, and when each row it passes fades. */
export declare function predictCrossings(previous: readonly string[], next: readonly string[], handled: string | null, places: ReadonlyMap<string, Box>, shifts: ReadonlyMap<string, number>): Readonly<{
    moved: string | null;
    crossings: ReadonlyMap<string, ListMotionCrossing>;
}>;
/** The ink of a passed row when that part of the way is behind it. */
export declare function inkAt([start, faded, returning, end]: ListMotionCrossing, way: number): number;
export {};
//# sourceMappingURL=list-motion-shifts.d.ts.map