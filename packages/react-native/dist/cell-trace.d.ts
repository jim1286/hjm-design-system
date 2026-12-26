import { type ReactNode } from "react";
import type { CellGridCell, CellGridContentAppearance } from "./cell-grid.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { CellGridCell, CellGridContentAppearance };
export type CellTraceProps = Readonly<{
    /** Accessible name of the whole board. */
    label: string;
    /** 2–10. Fixed: the board does not reflow by screen size, and a slot too narrow for 32pt cells gets smaller ones. */
    columns: number;
    /**
     * Row-major, 1–100 cells, the same cells as CellGrid. A `disabled` (dimmed) or `readOnly` (not dimmed: a wall, a
     * heading) cell takes no touch and is never in a path.
     */
    cells: readonly CellGridCell[];
    /**
     * Same as CellGrid: content centred in a cell; null or undefined keeps `cell.text`. Give a function from outside the
     * component or a `useCallback`: a new one every render redraws every cell's content while the finger moves.
     */
    renderCell?: (cell: CellGridCell, index: number, appearance: CellGridContentAppearance) => ReactNode;
    /**
     * The finger came down on a cell or entered another. `path` is every cell index since it came down, oldest first, so
     * replace the last value with it instead of adding to it. A cell is in it again when the finger came back to it. Never
     * empty here. Omit it when only the finished path matters.
     */
    onTrace?: (path: readonly number[]) => void;
    /**
     * Once for every trace: the finger lifted or the touch was taken away. A tap gives one cell. `[]` means the board got
     * other columns or another number of cells under the finger: clear what was shown and keep nothing.
     */
    onTraceEnd: (path: readonly number[]) => void;
    /**
     * Cell indexes joined by a line through their centres, under the cell contents. Default: no line. On a board that draws
     * one, pass `[]` while there is none, so the cells keep their layers.
     */
    line?: readonly number[];
    /** Name of the button that ends a trace made with a screen reader, which presses cells one by one ("Done"). */
    doneLabel: string;
    /** The whole board is dimmed and takes no touch. A trace that is under way ends. Default false. */
    disabled?: boolean;
    /** Canonical layout-only placement. Give the board `flex: 1` to fit a bounded height. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * CellTrace (beta): a CellGrid board on which a finger runs over cells. It owns the touch (internal/owned-touch.tsx), so a
 * scrolling body around it stays still. It reports the cells passed; what they mean, and what is shown for them, is the
 * product's (`cellBox`, `cellLine` and `linkCells` in the contract make the usual shapes).
 */
export declare function CellTrace({ label, columns, cells, renderCell, onTrace, onTraceEnd, line, doneLabel, disabled, layoutStyle }: CellTraceProps): import("react").JSX.Element;
//# sourceMappingURL=cell-trace.d.ts.map