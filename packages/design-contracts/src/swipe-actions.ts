// SwipeActions (2026-12-08 HJM extension design 2 §2): a list row slid sideways to reveal flat action tiles behind it,
// with a "more" icon button at the row end that does the same without the gesture.
//
// Why the decision moved here: the Native renderer handed it to Gesture Handler's ReanimatedSwipeable, which opens or
// closes from `(distance + toss × velocity) / friction` against half the panel, so a short flick opened or closed a
// row, and it set no vertical fail offset, so a diagonal scroll could catch a row. The rule now is position only
// (`openRatio`), a vertical yield (`activeOffsetPx`), and a resisted edge past the open position.
//
// The geometry functions are called on the UI thread from Reanimated gesture callbacks, so each starts with the
// "worklet" directive (the SwipeDeck precedent); on the Web and in node tests the directive is an inert string.
// Offsets are LTR: the row moves left (negative) to open; an RTL renderer flips the sign.
import { control, motion, spacing, spring } from "./foundations.js";
import { buttonRecipe } from "./base-recipes.js";
import { themeColor, type ColorReference } from "./color-references.js";
import { semanticColors } from "./semantic-colors.js";

export { validateActions, type RowAction } from "./interaction-adapters.js";

/** The surface the row sits on; the row is painted with it so the tiles behind never show through. */
export type SwipeActionsRowSurface = "canvas" | "default" | "sunken";
export type SwipeActionsTileTone = "default" | "danger";

export const swipeActionsBehavior = {
  /** The row drags only after this much horizontal travel; this much vertical travel first yields to the scroll. */
  activeOffsetPx: 12,
  /** A row let go past this share of the panel width opens; the release speed is not part of the decision. */
  openRatio: 0.4,
  /** Past the open position the row follows the finger at this ratio. It does not move the other way from closed. */
  edgeResistance: 0.25,
  /** Tiles go from this scale (and opacity 0) to 1 as the drag reaches the open threshold. */
  revealScale: 0.85,
  /** After a drag the row settles with the release speed and no overshoot. */
  settle: spring.responsive,
  /** Opening and closing from the more button or an accessibility action. */
  open: { duration: motion.normal, easing: "standard" },
  close: { duration: motion.fast, easing: "exit" },
} as const;

type TileColors = Readonly<{ background: ColorReference; content: ColorReference }>;

export const swipeActionsRecipe = {
  /** The tiles together stay within this share of the row width; past it every tile shrinks by the same ratio. */
  maxPanelRatio: 0.6,
  /** A tile is its label plus `spacing.md` each side, at least the touch target plus that padding (76). */
  tile: { minWidth: control.minTouchTarget + spacing.md * 2, paddingHorizontal: spacing.md, textVariant: "label" },
  tones: {
    // The brand tint, not the sunken gray: a neutral gray block reads as a disabled or empty area (portfolio rule
    // 2026-12-08 against gray fills; habit row's 이름 고치기, 2026-12-10 QA). Same tint as CellGrid's quiet keys.
    default: { background: semanticColors.surface.brand, content: semanticColors.content.primary },
    danger: { background: themeColor(buttonRecipe.tones.danger.background), content: themeColor(buttonRecipe.tones.danger.content) },
  } as const satisfies Record<SwipeActionsTileTone, TileColors>,
  /** A tile's press shows the pressed state layer at once and fades it over `motion.fast` (frequency rule). */
  pressed: { overlay: semanticColors.interaction.pressed, fadeDuration: motion.fast },
  rowSurfaces: {
    canvas: semanticColors.canvas,
    default: semanticColors.surface.default,
    sunken: semanticColors.surface.sunken,
  } as const satisfies Record<SwipeActionsRowSurface, ColorReference>,
  /** The row-end more button: the path for anyone who cannot drag (WCAG 2.5.7). Lucide `Ellipsis`. */
  more: { size: "medium", tone: "ghost" },
  defaults: { rowSurface: "canvas" },
} as const;

/** The tile colours of an action intent. */
export function resolveSwipeActionsTileTone(intent: "default" | "danger" | undefined): TileColors {
  return swipeActionsRecipe.tones[intent === "danger" ? "danger" : "default"];
}

/**
 * The row offset while dragging (LTR, open is negative). `start` is the displayed offset where the drag began (a row
 * caught mid-settle resumes under the finger, including from the resisted zone). A closed row does not move toward
 * the closed side; past the open position the row follows at `edgeResistance`.
 */
export function resolveSwipeActionsOffset(start: number, translation: number, panelWidth: number): number {
  "worklet";
  if (!(panelWidth > 0)) return 0;
  const resistance = swipeActionsBehavior.edgeResistance;
  const startRaw = start < -panelWidth ? -panelWidth + (start + panelWidth) / resistance : start;
  const raw = startRaw + translation;
  if (raw >= 0) return 0;
  if (raw >= -panelWidth) return raw;
  return -panelWidth + (raw + panelWidth) * resistance;
}

/** Whether a row let go at `offset` opens. Position only: there is deliberately no velocity argument. */
export function resolveSwipeActionsRelease(offset: number, panelWidth: number): "open" | "closed" {
  "worklet";
  return panelWidth > 0 && -offset > panelWidth * swipeActionsBehavior.openRatio ? "open" : "closed";
}

/**
 * The tiles' reveal at `offset`: progress = travel ÷ (panel × openRatio), clamped to 0–1; opacity follows it, scale goes
 * from `revealScale` to 1; `armed` once a release would open the row.
 */
export function swipeActionsReveal(offset: number, panelWidth: number): Readonly<{ opacity: number; scale: number; armed: boolean }> {
  "worklet";
  if (!(panelWidth > 0)) return { opacity: 0, scale: swipeActionsBehavior.revealScale, armed: false };
  const threshold = panelWidth * swipeActionsBehavior.openRatio;
  const progress = Math.max(0, Math.min(1, -offset / threshold));
  return {
    opacity: progress,
    scale: swipeActionsBehavior.revealScale + (1 - swipeActionsBehavior.revealScale) * progress,
    armed: -offset > threshold,
  };
}

/**
 * Tile widths from the measured label widths: label + padding, at least `tile.minWidth`; when their sum passes
 * `maxPanelRatio` of the row width, every tile shrinks by the same ratio (the labels then truncate on one line). Whole
 * points, so no seam opens between tiles.
 */
export function resolveSwipeActionsTileWidths(labelWidths: readonly number[], rowWidth: number): readonly number[] {
  const { minWidth, paddingHorizontal } = swipeActionsRecipe.tile;
  const natural = labelWidths.map((width) => Math.max(minWidth, Math.ceil(width) + paddingHorizontal * 2));
  const total = natural.reduce((sum, width) => sum + width, 0);
  const cap = Math.max(0, rowWidth) * swipeActionsRecipe.maxPanelRatio;
  if (total <= cap || total === 0) return natural;
  return natural.map((width) => Math.floor((width * cap) / total));
}
