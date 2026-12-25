import { useRef, type ReactNode } from "react";
import { View } from "react-native";
import type { AspectRatioValue } from "@hjmds/design-contracts/components/aspect-ratio";
import {
  cellGridRecipe,
  resolveCellGridLayout,
  validateCellGrid,
  type CellGridCategoryTone,
  type CellGridCellDescriptor,
  type CellGridContentAppearance,
  type CellGridGap,
  type CellGridSelectedEdge,
  type CellGridTone,
  type CellGridVariant,
} from "@hjmds/design-contracts/components/cell-grid";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { CellBoard, useCellBoardSlot } from "./internal/cell-board.js";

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

export function CellGrid(props: CellGridProps) {
  const variant = props.variant ?? cellGridRecipe.defaults.variant;
  const recipe = cellGridRecipe.variants[variant];
  const gap = props.gap ?? recipe.gap;
  const aspectRatio = props.cellAspectRatio ?? recipe.aspectRatio;
  const framed = props.framed ?? recipe.framed;
  const interactive = props.onCellPress !== undefined || props.onCellLongPress !== undefined;
  validateCellGrid({ label: props.label, variant, columns: props.columns, cells: props.cells, gap, aspectRatio, interactive });
  const handlers = useRef({ press: props.onCellPress, longPress: props.onCellLongPress });
  // Cells are memoised and read the latest callbacks from here, so a new inline callback does not redraw the board.
  handlers.current = { press: props.onCellPress, longPress: props.onCellLongPress };
  const { rootRef, onLayout, slot } = useCellBoardSlot();
  const layout = slot ? resolveCellGridLayout({ variant, columns: props.columns, cellCount: props.cells.length, gap, framed, aspectRatio, width: slot.width,
    ...(slot.height === undefined ? {} : { height: slot.height }) }) : null;
  return (
    <View
      ref={rootRef}
      accessibilityLabel={props.label}
      onLayout={onLayout}
      style={[{ alignSelf: "stretch", alignItems: "center", justifyContent: "center" }, props.layoutStyle]}
    >
      {layout ? (
        <CellBoard cells={props.cells} layout={layout} variant={variant} framed={framed} disabled={props.disabled ?? false}
          selectedEdge={props.selectedEdge ?? cellGridRecipe.defaults.selectedEdge} touch={interactive ? "press" : "none"}
          longPress={props.onCellLongPress !== undefined} handlers={handlers} renderCell={props.renderCell} />
      ) : null}
    </View>
  );
}
