/**
 * CellTrace (beta, 2026-12-25 Utilverse parts: one-line puzzles, word search, boxes that add up to ten and painted boards
 * could only be pressed cell by cell). Which cells of a CellGrid board a moving finger enters, and the three shapes a
 * product makes of them. The board draws and announces; the product decides what a path means.
 */
import { type CellGridCellDescriptor } from "./cell-grid.js";
/** A drawn board, in points from its own top left. */
export type CellTraceGeometry = Readonly<{
    columns: number;
    cellCount: number;
    cellWidth: number;
    cellHeight: number;
    gap: number;
    framePadding: number;
}>;
export type CellTracePoint = Readonly<{
    x: number;
    y: number;
}>;
export declare const cellTraceRecipe: {
    /** The board is CellGrid's framed board. Its outline stands inside a filled cell, where the frame cannot swallow it. */
    readonly selectedEdge: "inset";
    /**
     * How far from its centre a cell reaches along `|x| + |y|`, in cells: a square without its four corners. A diagonal then
     * passes between two cells without taking either, and a run along a row takes every cell even near the row's edge.
     */
    readonly cornerCut: 0.6;
    /**
     * The line goes under the cell contents. Over them no opacity kept both the line at 3:1 and the text at 4.5:1; under
     * them these do in both themes (line 3.35 and 3.42 on a plate, text 4.95 and 4.63 on the line). `width` is a share of
     * the cell's shorter side.
     */
    readonly line: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly width: 0.6;
        readonly opacity: {
            readonly light: 0.65;
            readonly dark: 0.55;
        };
    };
    /** Between the board and the button that ends a screen reader's trace. */
    readonly gap: "sm";
};
/** CellGrid's own rules for a board (names, ids, 2–10 columns, 1–100 cells), and a name for the button. */
export declare function validateCellTrace(input: Readonly<{
    label: string;
    columns: number;
    cells: readonly CellGridCellDescriptor[];
    doneLabel: string;
}>): void;
/** The cell under a finger that has just come down. A gap or the frame belongs to the nearest cell. */
export declare function resolveCellTraceStart(geometry: CellTraceGeometry, at: CellTracePoint): number | null;
export declare function resolveCellTraceCenter(geometry: CellTraceGeometry, index: number): CellTracePoint;
/** The cells a straight move enters, in order, however far apart its two ends are. */
export declare function resolveCellTraceSteps(geometry: CellTraceGeometry, from: CellTracePoint, to: CellTracePoint): number[];
/** The path with the cells of one move added: no cell twice in a row, none that takes no touch. The same array if nothing was. */
export declare function appendCellTrace(path: readonly number[], steps: readonly number[], blocked: (index: number) => boolean): readonly number[];
/**
 * Every cell of the box whose opposite corners are the first and last cell of `path`, row by row. `[]` for `[]`. It knows
 * the columns, not the cell count: on a board whose last row is short the box can hold numbers past the last cell, so look
 * a cell up before using it.
 */
export declare function cellBox(columns: number, path: readonly number[]): number[];
/** The straight run from the first cell of `path` toward its last, along the nearest of the eight directions. `[]` for `[]`. */
export declare function cellLine(columns: number, path: readonly number[]): number[];
export type LinkCellsOptions = Readonly<{
    /** Cells that touch at a corner are neighbours too. Default false. */
    diagonal?: boolean;
    /** Whether the line may go from one cell to the next (a wall, another colour). Default: always. */
    canEnter?: (to: number, from: number) => boolean;
}>;
/** `path` as one unbroken line: only neighbours, no cell twice, and going back one cell takes the last one off. `[]` for `[]`. */
export declare function linkCells(columns: number, path: readonly number[], { diagonal, canEnter }?: LinkCellsOptions): number[];
/** SVG path through cell centres. A number that is not on the board is left out; one cell is a dot. */
export declare function cellTraceLinePath(geometry: CellTraceGeometry, line: readonly number[]): string;
//# sourceMappingURL=cell-trace.d.ts.map