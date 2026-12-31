import { type PatternBoardColor, type PatternBoardPlace, type PatternBoardSize } from "@hjmds/design-contracts/components/pattern-board";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { PatternBoardColor, PatternBoardPlace };
/** A cell as `labels.cell` gets it. `color` is null for an empty one, `current` is whether it is in `currentRow`. */
export type PatternBoardCell = PatternBoardPlace & Readonly<{
    color: PatternBoardColor | null;
    current: boolean;
}>;
/** The part of the pattern that is shown large. */
export type PatternBoardWindow = PatternBoardPlace & PatternBoardSize;
export type PatternBoardLabels = Readonly<{
    /** Screen-reader name of a large cell: its place, its colour in words, and that it is in the current row. */
    cell: (cell: PatternBoardCell) => string;
    /** Name of the whole picture, said again when an arrow has moved the window: "rows 1 to 8, columns 9 to 16". */
    window: (window: PatternBoardWindow) => string;
    up: string;
    down: string;
    left: string;
    right: string;
}>;
export type PatternBoardProps = Readonly<{
    /** Accessible name of the board. */
    label: string;
    /** Whole numbers from 2 to 40. */
    columns: number;
    rows: number;
    /** Row-major, exactly `columns × rows`: a color id, or null for an empty cell. Give a new array when a cell changes. */
    cells: readonly (string | null)[];
    /** Ids must be unique. A cell whose id is not here is drawn empty. */
    colors: readonly PatternBoardColor[];
    /**
     * Once a stroke, when the finger lifts or the touch is taken away: every cell it ran over, once each, as indexes into
     * `cells`, and the `paint` it began with. The board has shown the stroke by itself until then; set `cells` here at once.
     * Cells that already had the color are among them. Omit it for a board that is only read.
     */
    onPaint?: (indexes: readonly number[], color: string | null) => void;
    /** The color id a stroke leaves, or null to empty cells. Required with `onPaint`. */
    paint?: string | null;
    /**
     * The row being worked on, from 0, or null. It is marked in both pictures, and a change brings it to the middle of the
     * window. A number past the pattern (the last row is done) marks nothing.
     */
    currentRow?: number | null;
    /** Size of the window in cells, 4 to 10, default 8. A smaller pattern is shown whole, without the picture and the arrows. */
    windowColumns?: number;
    windowRows?: number;
    /** Top-left cell of the window at first. Default: the first column, and the current row in the middle. */
    initialWindow?: PatternBoardPlace;
    /** The window moved: an arrow, a finger on the picture, or `currentRow`. */
    onWindowChange?: (at: PatternBoardPlace) => void;
    labels: PatternBoardLabels;
    /** Canonical layout-only placement. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * PatternBoard (beta): a pattern of up to 40 × 40 colored cells. Above, the whole of it as a small picture; below, one window
 * of it at the size of a finger, painted by running over it. A finger on the picture or the arrows move the window. For up to
 * 100 cells that all fit the screen, or cells that mean more than a color, use CellTrace or CellGrid.
 */
export declare function PatternBoard({ label, columns, rows, cells, colors, onPaint, paint, currentRow, windowColumns, windowRows, initialWindow, onWindowChange, labels, layoutStyle }: PatternBoardProps): import("react").JSX.Element;
//# sourceMappingURL=pattern-board.d.ts.map