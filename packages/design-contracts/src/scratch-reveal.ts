/**
 * ScratchReveal (beta, 2026-12-30 Utilverse parts: scratch cards were built from pressed cells or a button). How wide a
 * finger scratches and how much of the cover is gone. The area is counted in cells: reading the drawn mask back would
 * need a native module.
 */
import { spacing } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

export type ScratchRevealTone = "brand" | "soft";
export type ScratchPoint = Readonly<{ x: number; y: number }>;
export type ScratchGrid = Readonly<{ width: number; height: number; columns: number; rows: number; brush: number }>;

export const scratchRevealRecipe = {
  /** Opaque, or what is underneath would show before it is scratched. */
  tones: {
    brand: { background: semanticColors.action.brand.background, content: semanticColors.action.brand.content },
    soft: { background: semanticColors.surface.brand, content: semanticColors.content.primary },
  },
  /** A fingertip wide, but on a small card at most this share of its shorter side: one touch must not open it. */
  brush: { size: 44, share: 0.4 },
  /** A finger this near its last point adds nothing to the line. */
  minMove: 4,
  /** Points in one path. A longer scratch goes on in a new path, so a move sends only the last one again. */
  pathPoints: 32,
  /** Side of a counted cell, and the most cells along one side. */
  cell: { size: 10, max: 48 },
  /** Share of the cover to scratch before the rest goes. */
  revealAt: 0.5,
  label: { inset: spacing.md },
} as const;

export function validateScratchReveal(input: Readonly<{ label: string; accessibilityLabel: string; revealAt: number }>): void {
  if (!input.label.trim()) throw new TypeError("ScratchReveal requires a label");
  if (!input.accessibilityLabel.trim()) throw new TypeError("ScratchReveal accessibilityLabel must not be empty");
  if (!(input.revealAt > 0 && input.revealAt <= 1)) throw new RangeError("ScratchReveal revealAt must be above 0 and at most 1");
}

export function resolveScratchGrid(width: number, height: number): ScratchGrid {
  const { brush, cell } = scratchRevealRecipe;
  const count = (side: number) => Math.max(1, Math.min(cell.max, Math.round(side / cell.size)));
  return { width, height, columns: count(width), rows: count(height), brush: Math.min(brush.size, Math.min(width, height) * brush.share) };
}

/** Cells whose centre a finger moving straight from one point to another scratches. Both points the same: a touch. */
export function scratchedCells(grid: ScratchGrid, from: ScratchPoint, to: ScratchPoint): number[] {
  const cellWidth = grid.width / grid.columns, cellHeight = grid.height / grid.rows, reach = grid.brush / 2;
  const first = (a: number, b: number, size: number) => Math.max(0, Math.floor((Math.min(a, b) - reach) / size));
  const last = (a: number, b: number, size: number, count: number) => Math.min(count - 1, Math.floor((Math.max(a, b) + reach) / size));
  const dx = to.x - from.x, dy = to.y - from.y, length = dx * dx + dy * dy;
  const cells: number[] = [];
  for (let row = first(from.y, to.y, cellHeight); row <= last(from.y, to.y, cellHeight, grid.rows); row += 1) {
    for (let column = first(from.x, to.x, cellWidth); column <= last(from.x, to.x, cellWidth, grid.columns); column += 1) {
      const x = (column + 0.5) * cellWidth - from.x, y = (row + 0.5) * cellHeight - from.y;
      const along = length === 0 ? 0 : Math.max(0, Math.min(1, (x * dx + y * dy) / length));
      if (Math.hypot(x - along * dx, y - along * dy) <= reach) cells.push(row * grid.columns + column);
    }
  }
  return cells;
}

const tenth = (value: number) => Math.round(value * 10) / 10;

/** SVG path of a scratch. One point is a dot; the caller draws it with round ends. */
export function scratchPath(points: readonly ScratchPoint[]): string {
  if (points.length === 0) return "";
  const [first, ...rest] = points.map(({ x, y }) => `${tenth(x)},${tenth(y)}`);
  return rest.length === 0 ? `M${first}l0.1,0` : `M${first}L${rest.join("L")}`;
}

/** Text drawn in SVG does not wrap: a label wider than the cover gets smaller. Widths are estimates, Hangul a full em. */
export function resolveScratchLabelSize(label: string, grid: Pick<ScratchGrid, "width" | "height">, size: number): number {
  let ems = 0;
  for (const letter of label) ems += /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]|\p{Extended_Pictographic}/u.test(letter) ? 1 : 0.6;
  return tenth(Math.max(1, Math.min(size, (grid.width - scratchRevealRecipe.label.inset * 2) / Math.max(ems, 1), grid.height * 0.6)));
}
