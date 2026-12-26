import { type ReactNode } from "react";
import type { AspectRatioValue } from "@hjmds/design-contracts/components/aspect-ratio";
import { type CellGridCategoryTone, type CellGridCellDescriptor, type CellGridContentAppearance, type CellGridGap, type CellGridSelectedEdge, type CellGridTone, type CellGridVariant } from "@hjmds/design-contracts/components/cell-grid";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { CellGridCategoryTone, CellGridContentAppearance, CellGridGap, CellGridSelectedEdge, CellGridTone, CellGridVariant };
export type CellGridCell = CellGridCellDescriptor;
/**
 * CellGrid (beta): a fixed number of pressable cells — a board (puzzle, tic-tac-toe) or a keypad (calculator). The
 * column count is one number that does not follow the screen size, and the cells are sized from the grid's own measured
 * slot, never the window, so the grid fits a mini-app body or a sheet. Cell contents and names come from the product.
 */
export type CellGridProps = Readonly<{
    /** Accessible name of the whole grid. */
    label: string;
    variant?: CellGridVariant;
    /** Board 2–10, keypad 3–5. Fixed: the grid does not reflow by screen size. */
    columns: number;
    /** Row-major, 1–100 cells. */
    cells: readonly CellGridCell[];
    /**
     * Content centred in a cell (a mark, a glyph). Not a press target; the cell is. Replaces `cell.text`; returning null or
     * undefined keeps the default `cell.text` for that cell, so one icon key needs no copy of the text path. `appearance` is
     * the cell's content ink, glyph size and stroke — spread it onto a Lucide icon (`<Delete {...appearance} />`) so the
     * glyph matches the cell's tone instead of a fixed Icon tone.
     */
    renderCell?: (cell: CellGridCell, index: number, appearance: CellGridContentAppearance) => ReactNode;
    /**
     * Omit it (and `onCellLongPress`) for a display-only grid: every cell is announced as text and nothing is pressable.
     * A keypad must have it (TypeError).
     */
    onCellPress?: (id: string, index: number) => void;
    onCellLongPress?: (id: string, index: number) => void;
    /** Width ÷ height of a cell. Board `"square"`, keypad `"landscape"` (4:3). */
    cellAspectRatio?: AspectRatioValue;
    /** Board `"xxs"`, keypad `"xs"`. */
    gap?: CellGridGap;
    /** Sunken frame around the cells. Board `true`, keypad `false`. */
    framed?: boolean;
    /**
     * Where a selected `brand` or `category` cell is outlined. `"flush"` (default) is the cell's edge, where the outline can
     * look like part of the frame; `"inset"` stands inside the cell with its fill on both sides. Other tones do not change.
     */
    selectedEdge?: CellGridSelectedEdge;
    disabled?: boolean;
    /** Canonical layout-only placement. Give the grid `flex: 1` to fit a bounded height (it then fits the smaller side). */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function CellGrid(props: CellGridProps): import("react").JSX.Element;
//# sourceMappingURL=cell-grid.d.ts.map