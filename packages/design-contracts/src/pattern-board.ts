/**
 * PatternBoard (beta, 2026-12-30 Utilverse parts: a bead, crochet or cross-stitch pattern has up to 1,600 cells, and CellGrid
 * and CellTrace stop at 100 cells and 10 columns because each of theirs is a pressed and announced View). The whole pattern as
 * a small picture, one window of it large enough for a finger, and the row being worked on. The product owns the pattern, the
 * colours and every word; this file turns them into places, paths and colours.
 */
import { cellGridCategoryTones, cellGridRecipe, resolveCellGridCategoryColors, resolveCellGridLayout, type CellGridCategoryTone, type CellGridLayout } from "./cell-grid.js";
import type { ResolvedTheme, ThemeColors } from "./colors.js";
import { control, radius, spacing, stroke } from "./foundations.js";
import { contrastRatio } from "./palette-contrast.js";
import { semanticColors } from "./semantic-colors.js";

/** Zero-based, from the top left. */
export type PatternBoardPlace = Readonly<{ column: number; row: number }>;
export type PatternBoardSize = Readonly<{ columns: number; rows: number }>;

export type PatternBoardColor = Readonly<{
  id: string;
  /**
   * `"category1"` to `"category8"`, which follow the theme, or a six-digit hex (`"#d94f4f"`) for the colour of a real bead or
   * thread, which is the same in both themes.
   */
  color: string;
  /** One or two letters drawn on the large cells, so a pattern can be read without telling the colours apart. */
  symbol?: string;
}>;

export const patternBoardRecipe = {
  /** Beyond 40 a cell of the whole picture is under 4pt on a phone. */
  size: { min: 2, max: 40 },
  /** Cells along one side of the window. At 10 a cell is about 29pt on a 343pt slot. */
  window: { min: 4, max: 10, default: 8 },
  /** On a tablet the window stops growing here. */
  maxWidth: 520,
  /** An arrow moves the window by this share of itself, so half of what was seen stays in sight. */
  step: 0.5,
  overview: {
    side: { min: 96, max: 200 },
    /** Around the picture: room for the window's outline and the row's two marks. */
    inset: spacing.xs,
    border: { color: semanticColors.border.default, width: stroke.default },
    /** Two lines, because it lies on a pattern of any colour: one of them stands out. Both are outside the window's cells. */
    window: { border: semanticColors.content.primary, width: stroke.strong, inner: semanticColors.surface.default, innerWidth: stroke.default },
    /** Left and right of the current row, not on it: a line around a 4pt row would hide its neighbours. */
    row: { color: semanticColors.content.brand, size: 4 },
  },
  cell: {
    /** An empty cell is an outline and never a grey fill. */
    empty: semanticColors.border.controlSubtle,
    /** A fill this close to the page (white thread on a light page) gets the stronger outline. */
    faint: { below: 1.5, border: semanticColors.border.control },
    border: stroke.default,
    corner: { max: radius.sm, share: 1 / 4 },
    text: { regular: "bodyLarge", compact: "label", compactBelow: 36 },
  },
  /** Drawn in the middle of the 4pt gap between two rows, so it touches no cell. */
  row: { border: semanticColors.content.brand, width: stroke.strong, outset: 3 },
  arrows: { size: control.minTouchTarget, gap: spacing.xxs },
  /** `overview`: picture to arrows. `window`: both to the window. */
  gaps: { overview: spacing.md, window: spacing.sm },
} as const;

const sixDigitHex = /^#[0-9a-f]{6}$/i;
const isCategory = (color: string): color is CellGridCategoryTone => (cellGridCategoryTones as readonly string[]).includes(color);

export function validatePatternBoard(input: PatternBoardSize & Readonly<{
  label: string; cells: readonly (string | null)[]; colors: readonly PatternBoardColor[]; windowColumns: number; windowRows: number;
}>): void {
  if (!input.label.trim()) throw new TypeError("PatternBoard requires a label");
  const { size, window } = patternBoardRecipe;
  for (const name of ["columns", "rows"] as const) {
    if (!Number.isInteger(input[name]) || input[name] < size.min || input[name] > size.max) throw new RangeError(`PatternBoard ${name} must be a whole number from ${size.min} to ${size.max}`);
  }
  for (const name of ["windowColumns", "windowRows"] as const) {
    if (!Number.isInteger(input[name]) || input[name] < window.min || input[name] > window.max) throw new RangeError(`PatternBoard ${name} must be a whole number from ${window.min} to ${window.max}`);
  }
  if (input.cells.length !== input.columns * input.rows) throw new RangeError(`PatternBoard needs ${input.columns * input.rows} cells (columns × rows) and got ${input.cells.length}`);
  const ids = new Set<string>();
  for (const { id, color } of input.colors) {
    if (!id.trim()) throw new TypeError("PatternBoard colors require a non-empty id");
    if (ids.has(id)) throw new TypeError(`PatternBoard color ids must be unique: ${id}`);
    ids.add(id);
    if (!isCategory(color) && !sixDigitHex.test(color)) throw new TypeError(`PatternBoard color ${id} must be "category1" to "category8" or a six-digit hex, got ${color}`);
  }
}

/** The window, no larger than the pattern. */
export function resolvePatternBoardWindow(pattern: PatternBoardSize, windowColumns: number, windowRows: number): PatternBoardSize {
  return { columns: Math.min(windowColumns, pattern.columns), rows: Math.min(windowRows, pattern.rows) };
}

/** The nearest place whose whole window is on the pattern. */
export function clampPatternBoardPlace(pattern: PatternBoardSize, window: PatternBoardSize, at: PatternBoardPlace): PatternBoardPlace {
  const fit = (value: number, most: number) => (Number.isFinite(value) ? Math.max(0, Math.min(most, Math.round(value))) : 0);
  return { column: fit(at.column, pattern.columns - window.columns), row: fit(at.row, pattern.rows - window.rows) };
}

/** Top row of a window with `row` in its middle, before clamping. */
export const centerPatternBoardRow = (window: PatternBoardSize, row: number): number => row - Math.floor(window.rows / 2);

export function stepPatternBoardPlace(pattern: PatternBoardSize, window: PatternBoardSize, at: PatternBoardPlace, columns: -1 | 0 | 1, rows: -1 | 0 | 1): PatternBoardPlace {
  const step = (cells: number) => Math.max(1, Math.floor(cells * patternBoardRecipe.step));
  return clampPatternBoardPlace(pattern, window, { column: at.column + columns * step(window.columns), row: at.row + rows * step(window.rows) });
}

/** Side of one cell of the whole picture, in whole device pixels: on a fraction, a line of background shows between two colours. */
export function resolvePatternBoardOverviewCell(pattern: PatternBoardSize, slotWidth: number, pixelRatio: number): number {
  const { arrows, gaps, overview } = patternBoardRecipe;
  const beside = slotWidth - (arrows.size * 3 + arrows.gap * 2) - gaps.overview - overview.inset * 2;
  const side = Math.max(overview.side.min, Math.min(overview.side.max, beside));
  return Math.max(1, Math.floor((side / Math.max(pattern.columns, pattern.rows)) * pixelRatio)) / pixelRatio;
}

/** The place whose window has a point of the whole picture in its middle. `at` is measured from the picture's own corner. */
export function patternBoardPlaceAt(pattern: PatternBoardSize, window: PatternBoardSize, cell: number, at: Readonly<{ x: number; y: number }>): PatternBoardPlace {
  return clampPatternBoardPlace(pattern, window, { column: at.x / cell - window.columns / 2, row: at.y / cell - window.rows / 2 });
}

/** The window is CellGrid's board: the same whole-point cells and gaps, smaller when the slot is narrow. */
export function resolvePatternBoardWindowLayout(window: PatternBoardSize, width: number, height?: number): CellGridLayout {
  return resolveCellGridLayout({ variant: "board", columns: window.columns, cellCount: window.columns * window.rows, gap: cellGridRecipe.variants.board.gap,
    framed: true, aspectRatio: "square", belowMinimum: "shrink", width: Math.min(width, patternBoardRecipe.maxWidth), ...(height === undefined ? {} : { height }) });
}

/**
 * The whole pattern as one SVG path a colour, one unit a cell. Neighbours of a colour in a row are one rectangle, and so are
 * equal runs in rows below each other. One path has no seam between its own rectangles, and 1,600 Views become a few shapes.
 */
export function patternBoardPaths(cells: readonly (string | null)[], columns: number): ReadonlyMap<string, string> {
  type Box = { id: string; x: number; y: number; width: number; height: number };
  const boxes: Box[] = [];
  // Boxes that reach the row above, by their first column.
  let above = new Map<number, Box>();
  for (let start = 0, y = 0; start < cells.length; start += columns, y += 1) {
    const here = new Map<number, Box>();
    const end = Math.min(columns, cells.length - start);
    for (let x = 0; x < end;) {
      const id = cells[start + x] ?? null, first = x;
      do x += 1; while (x < end && (cells[start + x] ?? null) === id);
      if (id === null) continue;
      let box = above.get(first);
      if (box?.id === id && box.width === x - first) box.height += 1;
      else { box = { id, x: first, y, width: x - first, height: 1 }; boxes.push(box); }
      here.set(first, box);
    }
    above = here;
  }
  const paths = new Map<string, string>();
  for (const { id, x, y, width, height } of boxes) paths.set(id, `${paths.get(id) ?? ""}M${x} ${y}h${width}v${height}h${-width}z`);
  return paths;
}

export type PatternBoardPaint = Readonly<{ fill: string; ink: string; faint: boolean; symbol: string | undefined }>;

/** Fill of a colour, the ink that reads best on it, and whether it needs an outline to be seen on the page. */
export function resolvePatternBoardPaint({ color, symbol }: PatternBoardColor, theme: ResolvedTheme, palette: Readonly<ThemeColors>): PatternBoardPaint {
  const category = isCategory(color) ? resolveCellGridCategoryColors(color, theme, palette) : null;
  const fill = category?.background ?? color;
  const ink = category?.content ?? [palette.onStatusFill, ...cellGridRecipe.category.darkInks]
    .reduce((best, next) => (contrastRatio(next, fill) > contrastRatio(best, fill) ? next : best));
  return { fill, ink, faint: contrastRatio(fill, palette.surface) < patternBoardRecipe.cell.faint.below, symbol };
}
