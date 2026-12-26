export type ListMotionChange = Readonly<{
    kind: "none";
}> | Readonly<{
    kind: "insert";
    id: string;
    index: number;
}> | Readonly<{
    kind: "remove";
    id: string;
    index: number;
}> | Readonly<{
    kind: "move";
}>;
export declare const listMotionRecipe: {
    /** Beyond this the rows that move are mostly off screen and measuring them costs more than the motion tells. */
    readonly maxItems: 30;
    readonly move: {
        readonly duration: 200;
        readonly easing: "standard";
    };
    /** What a row passed by the moved one fades to while their boxes meet: at equal ink neither could be read. */
    readonly passed: {
        readonly opacity: 0.16;
    };
    /** A line that rows pass is gone between these parts of a way one row long, so it never runs through their text. */
    readonly separator: {
        readonly out: 0.15;
        readonly in: 0.85;
    };
    /** The delay is what the row that stood there needs to clear the new one's text. */
    readonly insert: {
        readonly duration: 200;
        readonly delay: 40;
        readonly easing: "enter";
        readonly distance: 8;
    };
    /** The row fades first and the rows under it close the gap once it is gone. */
    readonly remove: {
        readonly duration: 120;
        readonly easing: "exit";
        readonly closeDelay: 120;
    };
};
/**
 * What changed between two orders. Only a single added or removed row, or the same rows in another order, is a change worth
 * following; a first load, a filter or a refetch that swaps several rows appears at once.
 */
export declare function resolveListMotionChange(previous: readonly string[], next: readonly string[]): ListMotionChange;
/**
 * The one row that was moved past the others, or null when the new order takes more than one move. Two neighbours that
 * swapped look the same whichever was moved: the row last pressed or focused (`handled`) tells, otherwise the one going up.
 */
export declare function resolveListMotionMoved(previous: readonly string[], next: readonly string[], handled: string | null): string | null;
type ListMotionTravel = Readonly<{
    from: number;
    to: number;
    height: number;
}>;
/** Parts of the way (0 to 1, after easing) at which a passed row starts to fade, is faded, comes back and is whole again. */
export type ListMotionCrossing = readonly [start: number, faded: number, returning: number, end: number];
/** When the moved row passes another, or null when they never meet. Without a moved row, any row on its way fades. */
export declare function resolveListMotionCrossing(moved: ListMotionTravel | null, row: ListMotionTravel): ListMotionCrossing | null;
/** `from` is the line's index in the old order, null for a new line. `hidden` is the part of the way it is not shown for. */
export type ListMotionLine = Readonly<{
    from: number | null;
    hidden: readonly [from: number, to: number] | null;
}>;
/** For every row after the first, by index: which old line the one above it goes on from, and whether rows pass it. */
export declare function resolveListMotionLines(change: ListMotionChange, previous: readonly string[], next: readonly string[]): readonly (ListMotionLine | null)[];
export {};
//# sourceMappingURL=list-motion.d.ts.map