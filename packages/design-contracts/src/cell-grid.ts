// CellGrid (beta, 2026-12-08 HJM extension design §1-4): a fixed number of pressable cells in rows — a game board or a
// keypad. Utilverse mini-apps built these from Pressable + aspectRatio per cell; `Grid` derives its column count from the
// window class and has no press, selection or per-cell accessibility, so neither covers it. The column count here is one
// number that does not follow the screen size, and the cell size comes from the measured slot, not the window.
import { control, glyph, opacity, resolveInnerRadius, spacing, stroke } from "./foundations.js";
import { buttonRecipe } from "./base-recipes.js";
import { aspectRatioRecipe, validateAspectRatioValue, type AspectRatioValue } from "./aspect-ratio.js";
import { themeColor, type ColorReference } from "./color-references.js";
import { THEMES, type ResolvedTheme, type ThemeColors } from "./colors.js";
import { datavizSeriesCount, resolveDatavizSeriesColor } from "./dataviz.js";
import type { IconWeight } from "./component-recipes.js";
import { contrastRatio } from "./palette-contrast.js";
import { semanticColors } from "./semantic-colors.js";

export type CellGridVariant = "board" | "keypad";
/**
 * Meaning-free classes (puzzle piece kinds, teams), 2026-12-08 HJM extension design 2 §1-4. The fills are the chart
 * series palette in the same order, so a board and a chart beside it never disagree and no new colour is invented;
 * the status tones would read as success/warning/danger.
 */
export type CellGridCategoryTone =
  | "category1" | "category2" | "category3" | "category4"
  | "category5" | "category6" | "category7" | "category8";
export type CellGridTone =
  | "neutral" | "quiet" | "muted" | "brand" | "success" | "warning" | "danger"
  | CellGridCategoryTone;
export type CellGridGap = "xxs" | "xs" | "sm";
/** Where the outline of a selected filled cell stands: on the cell's edge, or inside it with the fill on both sides. */
export type CellGridSelectedEdge = "flush" | "inset";

export type CellGridCellDescriptor = Readonly<{
  id: string;
  /** Screen-reader name of the cell ("row 3, column 2, on"). */
  accessibilityLabel: string;
  /** Text centred in the cell. Ignored when the renderer is given `renderCell`. */
  text?: string;
  tone?: CellGridTone;
  selected?: boolean;
  disabled?: boolean;
  /**
   * A cell that is not pressed (a lock, a fixed clue). It is not dimmed and has no pressed layer — unlike `disabled`,
   * which is a cell that cannot be pressed right now. Announced as text with its `accessibilityLabel`. Default false.
   */
  readOnly?: boolean;
}>;

/** What `renderCell` gets for the cell content; the names match Lucide icon props so they can be spread onto one. */
export type CellGridContentAppearance = Readonly<{ color: string; size: number; strokeWidth: number }>;

/** Colour roles of one tone. A null background is not painted (what is behind shows through). */
export type CellGridToneColors = Readonly<{ background: ColorReference | null; content: ColorReference; border: ColorReference | null }>;
type ToneColors = CellGridToneColors;

export const cellGridCategoryTones = [
  "category1", "category2", "category3", "category4", "category5", "category6", "category7", "category8",
] as const satisfies readonly CellGridCategoryTone[];

export function isCellGridCategoryTone(tone: CellGridTone): tone is CellGridCategoryTone {
  return (cellGridCategoryTones as readonly string[]).includes(tone);
}

const feedbackTone = (tone: "success" | "warning" | "danger"): ToneColors => ({
  background: semanticColors.feedback[tone].background,
  content: semanticColors.feedback[tone].foreground,
  border: null,
});
// Shared between the variants; only `neutral` differs (a plate on a board, an outlined key on a keypad).
const sharedTones = {
  muted: { background: semanticColors.surface.sunken, content: semanticColors.content.tertiary, border: null },
  brand: { background: semanticColors.action.brand.background, content: semanticColors.action.brand.content, border: null },
  success: feedbackTone("success"),
  warning: feedbackTone("warning"),
  danger: feedbackTone("danger"),
} as const satisfies Record<Exclude<CellGridTone, "neutral" | "quiet" | CellGridCategoryTone>, ToneColors>;

export const cellGridRecipe = {
  /** A board beyond 100 cells is a list or a canvas, not a grid of individually announced buttons. */
  maxCells: 100,
  defaults: { variant: "board", tone: "neutral", selectedEdge: "flush" },
  variants: {
    board: {
      columns: { min: 2, max: 10 },
      aspectRatio: "square",
      gap: "xxs",
      framed: true,
      // D11 (2026-12-08): board cells may fall below the 44pt touch target (a 9-column board is ~34pt on a 343pt
      // slot) but not below 32; a column count that would need smaller cells is rejected.
      minCellWidth: 32,
      minCellHeight: 32,
      textVariant: "bodyLarge",
      // Unframed cells keep a small corner; framed cells take the concentric radius of the frame (resolveInnerRadius).
      radius: "sm",
      /** Outside a frame a neutral plate is sunken so it shows on the canvas; inside the sunken frame it is the surface. */
      neutral: {
        unframed: { background: semanticColors.surface.sunken, content: semanticColors.content.primary, border: null },
        framed: { background: semanticColors.surface.default, content: semanticColors.content.primary, border: null },
      },
      /** An empty place on the board: not painted, so the frame's sunken face (or the canvas) shows through. */
      quiet: { background: null, content: semanticColors.content.secondary, border: null },
    },
    keypad: {
      columns: { min: 3, max: 5 },
      aspectRatio: "landscape",
      gap: "xs",
      framed: false,
      minCellWidth: control.minTouchTarget,
      // Keys are at least the large button height, like the primary actions beside a keypad.
      minCellHeight: control.buttonHeight.large,
      textVariant: "title",
      radius: buttonRecipe.shapes.rounded,
      // A neutral key uses the secondary button's roles so a calculator key reads as a button, not a board plate.
      neutral: {
        unframed: {
          background: themeColor(buttonRecipe.tones.secondary.background),
          content: themeColor(buttonRecipe.tones.secondary.content),
          border: themeColor(buttonRecipe.tones.secondary.border, buttonRecipe.tones.secondary.borderAlpha),
        },
        framed: {
          background: themeColor(buttonRecipe.tones.secondary.background),
          content: themeColor(buttonRecipe.tones.secondary.content),
          border: themeColor(buttonRecipe.tones.secondary.border, buttonRecipe.tones.secondary.borderAlpha),
        },
      },
      /**
       * A function key (clear, delete, sign) set apart from the outlined digit keys. Body-colour text so it does not
       * read as switched off (`muted` does); not the ghost button's bare key, which leaves a hole in the key rows.
       * The digit key's own surface with the lighter card hairline (2026-12-23). The pale brand plate before it, chosen
       * because grey plates are out (2026-12-08 owner rule), read as a selected key beside white ones in the iOS captures.
       * A selected key keeps its brand stroke.
       */
      quiet: { background: semanticColors.surface.default, content: semanticColors.content.primary, border: semanticColors.border.default },
    },
  },
  tones: sharedTones,
  /**
   * Category fills are `resolveDatavizSeriesColor(theme, n − 1)`; the ink is whichever candidate contrasts most. Badge
   * `categoryColor` uses the first two; the third (dark theme canvas) is added because teal `#0d9488` reaches only 4.42:1
   * with either of them. Every fill must reach `minimumContrast` (a contract test checks all 16).
   */
  category: { count: datavizSeriesCount, darkInks: [THEMES.light.text, THEMES.dark.bg], minimumContrast: 4.5 },
  /**
   * Content glyph (renderCell `appearance`): `glyph.md` from the touch-target cell width, `glyph.sm` below it. The stroke
   * is named as an Icon weight that the renderer resolves through `iconRecipe.weights`, as `selectionTreatmentContract`
   * does: reading the number here pulled the component-recipes metadata graph into this granular subpath.
   */
  content: { glyphSize: { regular: glyph.md, compact: glyph.sm, compactBelow: control.minTouchTarget }, weight: "regular" as IconWeight },
  frame: { background: semanticColors.surface.sunken, radius: "lg" },
  /** Neutral outlines (keypad keys) use the default stroke; selection is the strong brand stroke drawn inside the cell. */
  border: { width: stroke.default },
  /**
   * On filled tones (`brand`, `category*`) the brand stroke would sit on the same hue as the fill, so a selected filled
   * cell is outlined with its own content ink instead (`cellGridSelectionUsesContent`).
   *
   * `insetBy` is how far inside that ink outline stands with `selectedEdge: "inset"`. On the edge it meets the board
   * frame at about 1.2:1, so the cell only looks 2pt smaller; inside, the fill is on both sides (4.6:1 or more).
   */
  selected: { border: semanticColors.content.brand, width: stroke.strong, insetBy: stroke.strong },
  disabled: { opacity: opacity.disabled },
  /**
   * Pressing is the most frequent action on a board, so the frequency rule allows only the state layer: it appears at
   * once on press-in and fades on release with `motion.fast`; no size change and no bounce.
   */
  pressed: { overlay: semanticColors.interaction.pressed },
} as const;

export type CellGridLayout = Readonly<{
  rows: number;
  cellWidth: number;
  cellHeight: number;
  boardWidth: number;
  boardHeight: number;
  gap: number;
  /** Frame padding (the gap) when framed, 0 otherwise. */
  framePadding: number;
  frameRadius: "lg" | null;
  cellRadius: ReturnType<typeof resolveInnerRadius>;
}>;

type Geometry = Readonly<{ variant: CellGridVariant; columns: number; cellCount: number; gap: CellGridGap; framed: boolean; aspectRatio: AspectRatioValue }>;

const gaps = new Set<CellGridGap>(["xxs", "xs", "sm"]);
const variants = new Set<CellGridVariant>(["board", "keypad"]);

function validateGeometry({ variant, columns, cellCount, gap, aspectRatio }: Geometry): void {
  if (!variants.has(variant)) throw new TypeError(`Unsupported CellGrid variant: ${String(variant)}`);
  const range = cellGridRecipe.variants[variant].columns;
  if (!Number.isInteger(columns) || columns < range.min || columns > range.max) {
    throw new RangeError(`CellGrid ${variant} columns must be an integer from ${range.min} to ${range.max}`);
  }
  if (!Number.isInteger(cellCount) || cellCount < 1 || cellCount > cellGridRecipe.maxCells) {
    throw new RangeError(`CellGrid needs 1 to ${cellGridRecipe.maxCells} cells`);
  }
  if (!gaps.has(gap)) throw new TypeError(`Unsupported CellGrid gap: ${String(gap)}`);
  validateAspectRatioValue(aspectRatio);
}

/**
 * Rejects what a renderer cannot draw or announce: column range, cell limit, empty names, duplicate or empty ids, and a
 * keypad nobody can press. `interactive` is whether the grid takes presses at all (default true); a display-only board
 * keeps every other rule (sizes, names), so a preview cell measures like a board cell.
 */
export function validateCellGrid(input: Readonly<{
  label: string;
  variant: CellGridVariant;
  columns: number;
  cells: readonly CellGridCellDescriptor[];
  gap: CellGridGap;
  aspectRatio: AspectRatioValue;
  interactive?: boolean;
}>): void {
  if (!input.label.trim()) throw new TypeError("CellGrid requires a label");
  if (input.variant === "keypad" && input.interactive === false) throw new TypeError("CellGrid keypad needs onCellPress");
  validateGeometry({ ...input, cellCount: input.cells.length, framed: false });
  const ids = new Set<string>();
  for (const cell of input.cells) {
    if (!cell.id.trim()) throw new TypeError("CellGrid cells require a non-empty id");
    if (ids.has(cell.id)) throw new TypeError(`CellGrid cell ids must be unique: ${cell.id}`);
    ids.add(cell.id);
    if (!cell.accessibilityLabel.trim()) throw new TypeError(`CellGrid cell ${cell.id} requires an accessibilityLabel`);
  }
}

/**
 * Cell and board size for a measured slot. Cell width is `floor((slot − frame padding × 2 − gap × (columns − 1)) /
 * columns)` — whole points, so no fractional seam opens between cells — and the board is centred in what remains. When
 * the slot's height is bounded (`height` > 0) the board also fits the height: a board keeps its cell ratio and shrinks,
 * a keypad shortens its keys. A cell below the variant minimum (board 32, keypad 44 wide / 52 high) is rejected, or with
 * `belowMinimum: "shrink"` drawn at the size that fits.
 */
export function resolveCellGridLayout(input: Geometry & Readonly<{ width: number; height?: number; belowMinimum?: "reject" | "shrink" }>): CellGridLayout {
  validateGeometry(input);
  const { variant, columns, cellCount, framed, width, height } = input;
  if (!Number.isFinite(width) || width <= 0) throw new RangeError("CellGrid needs a positive measured width");
  const recipe = cellGridRecipe.variants[variant];
  const ratio = typeof input.aspectRatio === "number" ? input.aspectRatio : aspectRatioRecipe.ratios[input.aspectRatio];
  const gap = spacing[input.gap];
  const framePadding = framed ? gap : 0;
  const rows = Math.ceil(cellCount / columns);
  let cellWidth = Math.floor((width - framePadding * 2 - gap * (columns - 1)) / columns);
  let cellHeight = variant === "keypad" ? Math.max(recipe.minCellHeight, Math.floor(cellWidth / ratio)) : Math.floor(cellWidth / ratio);
  if (height !== undefined && Number.isFinite(height) && height > 0) {
    const rowSpace = Math.floor((height - framePadding * 2 - gap * (rows - 1)) / rows);
    if (cellHeight > rowSpace) {
      if (variant === "board") {
        cellWidth = Math.min(cellWidth, Math.floor(rowSpace * ratio));
        cellHeight = Math.floor(cellWidth / ratio);
      } else cellHeight = rowSpace;
    }
  }
  if (input.belowMinimum === "shrink") {
    // A slot narrower than the gaps alone leaves nothing to divide.
    cellWidth = Math.max(1, cellWidth);
    cellHeight = Math.max(1, cellHeight);
  } else if (cellWidth < recipe.minCellWidth || cellHeight < recipe.minCellHeight) {
    throw new RangeError(`CellGrid ${variant} cells would be ${cellWidth}×${cellHeight}, below the ${recipe.minCellWidth}×${recipe.minCellHeight} minimum; use fewer columns or a larger slot`);
  }
  const frameRadius = framed ? cellGridRecipe.frame.radius : null;
  return {
    rows,
    cellWidth,
    cellHeight,
    boardWidth: cellWidth * columns + gap * (columns - 1) + framePadding * 2,
    boardHeight: cellHeight * rows + gap * (rows - 1) + framePadding * 2,
    gap,
    framePadding,
    frameRadius,
    cellRadius: frameRadius ? resolveInnerRadius(frameRadius, input.gap) : recipe.radius,
  };
}

/**
 * Colours of one cell: shared tones, with `neutral` taken from the variant (and from the frame on a board) and `quiet`
 * from the variant. Category tones are concrete per-theme colours — resolve them with `resolveCellGridCategoryColors`.
 */
export function resolveCellGridTone(variant: CellGridVariant, tone: Exclude<CellGridTone, CellGridCategoryTone>, framed: boolean): ToneColors {
  if (tone === "neutral") return cellGridRecipe.variants[variant].neutral[framed ? "framed" : "unframed"];
  if (tone === "quiet") return cellGridRecipe.variants[variant].quiet;
  const colors = (cellGridRecipe.tones as Readonly<Record<string, ToneColors>>)[tone];
  if (!colors) throw new TypeError(`Unsupported CellGrid tone: ${String(tone)}`);
  return colors;
}

/**
 * Fill and ink of a category cell for the active theme. The fill is the chart series colour of the same index; the ink
 * is the candidate (`onStatusFill`, light `text`, dark `bg`) with the highest contrast. Throws when even that is below
 * `cellGridRecipe.category.minimumContrast`, so a palette change cannot ship an unreadable cell.
 */
export function resolveCellGridCategoryColors(
  tone: CellGridCategoryTone,
  theme: ResolvedTheme,
  palette: Readonly<ThemeColors>,
): Readonly<{ background: string; content: string }> {
  const index = cellGridCategoryTones.indexOf(tone);
  if (index < 0) throw new TypeError(`Unsupported CellGrid category tone: ${String(tone)}`);
  const background = resolveDatavizSeriesColor(theme, index);
  const [content, ratio] = [palette.onStatusFill, ...cellGridRecipe.category.darkInks]
    .map((ink) => [ink, contrastRatio(ink, background)] as const)
    .reduce((best, next) => (next[1] > best[1] ? next : best));
  const minimum = cellGridRecipe.category.minimumContrast;
  if (ratio < minimum) {
    throw new RangeError(`CellGrid ${tone} (${theme} ${background}) reaches only ${ratio.toFixed(2)}:1 with every ink; cells need ${minimum}:1`);
  }
  return { background, content };
}

/** Whether a selected cell of this tone is outlined with its own content ink (filled tones) instead of the brand stroke. */
export function cellGridSelectionUsesContent(tone: CellGridTone): boolean {
  return tone === "brand" || isCellGridCategoryTone(tone);
}

/** Distance from a cell's edge to its selected outline. Only the content-ink outline of a filled tone ever moves inside. */
export function resolveCellGridSelectedInset(tone: CellGridTone, edge: CellGridSelectedEdge): number {
  return edge === "inset" && cellGridSelectionUsesContent(tone) ? cellGridRecipe.selected.insetBy : 0;
}

/** Glyph size for a cell's content: `glyph.md` (24) from a 44pt-wide cell, `glyph.sm` (20) below. */
export function resolveCellGridGlyphSize(cellWidth: number): number {
  const { regular, compact, compactBelow } = cellGridRecipe.content.glyphSize;
  return cellWidth >= compactBelow ? regular : compact;
}
