/**
 * CellTrace (beta, 2026-12-25 Utilverse parts: one-line puzzles, word search, boxes that add up to ten and painted boards
 * could only be pressed cell by cell). Which cells of a CellGrid board a moving finger enters, and the three shapes a
 * product makes of them. The board draws and announces; the product decides what a path means.
 */
import { cellGridRecipe, validateCellGrid, type CellGridCellDescriptor } from "./cell-grid.js";
import { semanticColors } from "./semantic-colors.js";

/** A drawn board, in points from its own top left. */
export type CellTraceGeometry = Readonly<{
  columns: number; cellCount: number;
  cellWidth: number; cellHeight: number; gap: number; framePadding: number;
}>;
export type CellTracePoint = Readonly<{ x: number; y: number }>;

export const cellTraceRecipe = {
  /** The board is CellGrid's framed board. Its outline stands inside a filled cell, where the frame cannot swallow it. */
  selectedEdge: "inset",
  /**
   * How far from its centre a cell reaches along `|x| + |y|`, in cells: a square without its four corners. A diagonal then
   * passes between two cells without taking either, and a run along a row takes every cell even near the row's edge.
   */
  cornerCut: 0.6,
  /**
   * The line goes under the cell contents. Over them no opacity kept both the line at 3:1 and the text at 4.5:1; under
   * them these do in both themes (line 3.35 and 3.42 on a plate, text 4.95 and 4.63 on the line). `width` is a share of
   * the cell's shorter side.
   */
  line: { color: semanticColors.content.brand, width: 0.6, opacity: { light: 0.65, dark: 0.55 } },
  /** Between the board and the button that ends a screen reader's trace. */
  gap: "sm",
} as const;

/** CellGrid's own rules for a board (names, ids, 2–10 columns, 1–100 cells), and a name for the button. */
export function validateCellTrace(input: Readonly<{ label: string; columns: number; cells: readonly CellGridCellDescriptor[]; doneLabel: string }>): void {
  const { gap, aspectRatio } = cellGridRecipe.variants.board;
  validateCellGrid({ label: input.label, variant: "board", columns: input.columns, cells: input.cells, gap, aspectRatio });
  if (!input.doneLabel.trim()) throw new TypeError("CellTrace requires a doneLabel");
}

/** The cell under a finger that has just come down. A gap or the frame belongs to the nearest cell. */
export function resolveCellTraceStart(geometry: CellTraceGeometry, at: CellTracePoint): number | null {
  const { columns, cellCount, cellWidth, cellHeight, gap, framePadding } = geometry;
  if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) return null;
  const rows = Math.ceil(cellCount / columns);
  const place = (value: number, size: number, count: number) =>
    Math.max(0, Math.min(count - 1, Math.floor((value - framePadding + gap / 2) / (size + gap))));
  const index = place(at.y, cellHeight, rows) * columns + place(at.x, cellWidth, columns);
  return index < cellCount ? index : null;
}

export function resolveCellTraceCenter(geometry: CellTraceGeometry, index: number): CellTracePoint {
  const { columns, cellWidth, cellHeight, gap, framePadding } = geometry;
  return {
    x: framePadding + (index % columns) * (cellWidth + gap) + cellWidth / 2,
    y: framePadding + Math.floor(index / columns) * (cellHeight + gap) + cellHeight / 2,
  };
}

// Half-open on the right and bottom, so a finger moving exactly along an edge is in one cell, not in two by turns.
const farEdge = 0.5 - 1e-6;

/** The cells a straight move enters, in order, however far apart its two ends are. */
export function resolveCellTraceSteps(geometry: CellTraceGeometry, from: CellTracePoint, to: CellTracePoint): number[] {
  if (![from.x, from.y, to.x, to.y].every(Number.isFinite)) return [];
  const { columns, cellCount, cellWidth, cellHeight, gap } = geometry;
  const rows = Math.ceil(cellCount / columns);
  const first = resolveCellTraceCenter(geometry, 0);
  // In cells: the centre of row r, column c is (c, r).
  const x = (from.x - first.x) / (cellWidth + gap), y = (from.y - first.y) / (cellHeight + gap);
  const dx = (to.x - from.x) / (cellWidth + gap), dy = (to.y - from.y) / (cellHeight + gap);
  const low = (start: number, move: number) => Math.max(0, Math.floor(Math.min(start, start + move)));
  const high = (start: number, move: number, count: number) => Math.min(count - 1, Math.ceil(Math.max(start, start + move)));
  const cut = cellTraceRecipe.cornerCut;
  const entered: { index: number; at: number }[] = [];
  for (let row = low(y, dy); row <= high(y, dy, rows); row += 1) {
    for (let column = low(x, dx); column <= high(x, dx, columns); column += 1) {
      const index = row * columns + column;
      if (index >= cellCount) continue;
      const u = x - column, v = y - row;
      // Each side: value + move * t <= limit. What is left of 0..1 is the part of the move inside the cell.
      let enter = 0, leave = 1;
      for (const [value, move, limit] of [
        [u, dx, farEdge], [-u, -dx, 0.5], [v, dy, farEdge], [-v, -dy, 0.5],
        [u + v, dx + dy, cut], [u - v, dx - dy, cut], [v - u, dy - dx, cut], [-u - v, -dx - dy, cut],
      ] as const) {
        if (move === 0) { if (value > limit) leave = -1; }
        else if (move > 0) leave = Math.min(leave, (limit - value) / move);
        else enter = Math.max(enter, (limit - value) / move);
      }
      if (enter <= leave) entered.push({ index, at: enter });
    }
  }
  return entered.sort((a, b) => a.at - b.at).map((entry) => entry.index);
}

/** The path with the cells of one move added: no cell twice in a row, none that takes no touch. The same array if nothing was. */
export function appendCellTrace(path: readonly number[], steps: readonly number[], blocked: (index: number) => boolean): readonly number[] {
  const next = [...path];
  for (const index of steps) if (index !== next[next.length - 1] && !blocked(index)) next.push(index);
  return next.length === path.length ? path : next;
}

const usable = (columns: number, path: readonly number[]) =>
  Number.isInteger(columns) && columns > 0 ? path.filter((index) => Number.isInteger(index) && index >= 0) : [];

/**
 * Every cell of the box whose opposite corners are the first and last cell of `path`, row by row. `[]` for `[]`. It knows
 * the columns, not the cell count: on a board whose last row is short the box can hold numbers past the last cell, so look
 * a cell up before using it.
 */
export function cellBox(columns: number, path: readonly number[]): number[] {
  const cells = usable(columns, path);
  if (cells.length === 0) return [];
  const a = cells[0]!, b = cells[cells.length - 1]!;
  const left = Math.min(a % columns, b % columns), right = Math.max(a % columns, b % columns);
  const top = Math.floor(Math.min(a, b) / columns), bottom = Math.floor(Math.max(a, b) / columns);
  const box: number[] = [];
  for (let row = top; row <= bottom; row += 1) for (let column = left; column <= right; column += 1) box.push(row * columns + column);
  return box;
}

/** The straight run from the first cell of `path` toward its last, along the nearest of the eight directions. `[]` for `[]`. */
export function cellLine(columns: number, path: readonly number[]): number[] {
  const cells = usable(columns, path);
  if (cells.length === 0) return [];
  const a = cells[0]!, b = cells[cells.length - 1]!;
  const dx = (b % columns) - (a % columns), dy = Math.floor(b / columns) - Math.floor(a / columns);
  const wide = Math.abs(dx), tall = Math.abs(dy), near = Math.min(wide, tall), far = Math.max(wide, tall);
  // Under 22.5 degrees from a row or a column it is that row or column. A slanted run ends at the shorter side, which
  // keeps it inside the rows and columns of the two ends (a short last row can still lack one of its cells).
  const slanted = near > far * Math.SQRT2 - far;
  const step = (slanted || wide >= tall ? Math.sign(dx) : 0) + (slanted || tall > wide ? Math.sign(dy) : 0) * columns;
  return Array.from({ length: (slanted ? near : far) + 1 }, (_, index) => a + step * index);
}

export type LinkCellsOptions = Readonly<{
  /** Cells that touch at a corner are neighbours too. Default false. */
  diagonal?: boolean;
  /** Whether the line may go from one cell to the next (a wall, another colour). Default: always. */
  canEnter?: (to: number, from: number) => boolean;
}>;

/** `path` as one unbroken line: only neighbours, no cell twice, and going back one cell takes the last one off. `[]` for `[]`. */
export function linkCells(columns: number, path: readonly number[], { diagonal = false, canEnter }: LinkCellsOptions = {}): number[] {
  const linked: number[] = [];
  for (const index of usable(columns, path)) {
    const last = linked[linked.length - 1];
    if (last === undefined) { linked.push(index); continue; }
    if (index === linked[linked.length - 2]) { linked.pop(); continue; }
    const wide = Math.abs((index % columns) - (last % columns)), tall = Math.abs(Math.floor(index / columns) - Math.floor(last / columns));
    const beside = diagonal ? Math.max(wide, tall) === 1 : wide + tall === 1;
    if (beside && !linked.includes(index) && (canEnter?.(index, last) ?? true)) linked.push(index);
  }
  return linked;
}

/** SVG path through cell centres. A number that is not on the board is left out; one cell is a dot. */
export function cellTraceLinePath(geometry: CellTraceGeometry, line: readonly number[]): string {
  const points = line.filter((index) => Number.isInteger(index) && index >= 0 && index < geometry.cellCount)
    .map((index) => resolveCellTraceCenter(geometry, index));
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0]!.x},${points[0]!.y}l0.1,0`;
  return `M${points.map(({ x, y }) => `${x},${y}`).join("L")}`;
}
