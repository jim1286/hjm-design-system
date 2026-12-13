import { type ColorReference } from "./color-references.js";
export { validateActions, type RowAction } from "./interaction-adapters.js";
/** The surface the row sits on; the row is painted with it so the tiles behind never show through. */
export type SwipeActionsRowSurface = "canvas" | "default" | "sunken";
export type SwipeActionsTileTone = "default" | "danger";
export declare const swipeActionsBehavior: {
    /** The row drags only after this much horizontal travel; this much vertical travel first yields to the scroll. */
    readonly activeOffsetPx: 12;
    /** A row let go past this share of the panel width opens; the release speed is not part of the decision. */
    readonly openRatio: 0.4;
    /** Past the open position the row follows the finger at this ratio. It does not move the other way from closed. */
    readonly edgeResistance: 0.25;
    /** Tiles go from this scale (and opacity 0) to 1 as the drag reaches the open threshold. */
    readonly revealScale: 0.85;
    /** After a drag the row settles with the release speed and no overshoot. */
    readonly settle: {
        readonly stiffness: 760;
        readonly damping: 52;
        readonly mass: 1;
    };
    /** Opening and closing from the more button or an accessibility action. */
    readonly open: {
        readonly duration: 200;
        readonly easing: "standard";
    };
    readonly close: {
        readonly duration: 120;
        readonly easing: "exit";
    };
};
type TileColors = Readonly<{
    background: ColorReference;
    content: ColorReference;
}>;
export declare const swipeActionsRecipe: {
    /** The tiles together stay within this share of the row width; past it every tile shrinks by the same ratio. */
    readonly maxPanelRatio: 0.6;
    /** A tile is its label plus `spacing.md` each side, at least the touch target plus that padding (76). */
    readonly tile: {
        readonly minWidth: number;
        readonly paddingHorizontal: 16;
        readonly textVariant: "label";
    };
    readonly tones: {
        readonly default: {
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceAccent";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
        };
        readonly danger: {
            readonly background: Readonly<{
                source: "theme";
                key: "dangerFill";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onDanger";
                alpha?: number;
            }>;
        };
    };
    /** A tile's press shows the pressed state layer at once and fades it over `motion.fast` (frequency rule). */
    readonly pressed: {
        readonly overlay: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fadeDuration: 120;
    };
    readonly rowSurfaces: {
        readonly canvas: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly default: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly sunken: Readonly<{
            source: "theme";
            key: "surfaceAlt";
            alpha?: number;
        }>;
    };
    /** The row-end more button: the path for anyone who cannot drag (WCAG 2.5.7). Lucide `Ellipsis`. */
    readonly more: {
        readonly size: "medium";
        readonly tone: "ghost";
    };
    readonly defaults: {
        readonly rowSurface: "canvas";
    };
};
/** The tile colours of an action intent. */
export declare function resolveSwipeActionsTileTone(intent: "default" | "danger" | undefined): TileColors;
/**
 * The row offset while dragging (LTR, open is negative). `start` is the displayed offset where the drag began (a row
 * caught mid-settle resumes under the finger, including from the resisted zone). A closed row does not move toward
 * the closed side; past the open position the row follows at `edgeResistance`.
 */
export declare function resolveSwipeActionsOffset(start: number, translation: number, panelWidth: number): number;
/** Whether a row let go at `offset` opens. Position only: there is deliberately no velocity argument. */
export declare function resolveSwipeActionsRelease(offset: number, panelWidth: number): "open" | "closed";
/**
 * The tiles' reveal at `offset`: progress = travel ÷ (panel × openRatio), clamped to 0–1; opacity follows it, scale goes
 * from `revealScale` to 1; `armed` once a release would open the row.
 */
export declare function swipeActionsReveal(offset: number, panelWidth: number): Readonly<{
    opacity: number;
    scale: number;
    armed: boolean;
}>;
/**
 * Tile widths from the measured label widths: label + padding, at least `tile.minWidth`; when their sum passes
 * `maxPanelRatio` of the row width, every tile shrinks by the same ratio (the labels then truncate on one line). Whole
 * points, so no seam opens between tiles.
 */
export declare function resolveSwipeActionsTileWidths(labelWidths: readonly number[], rowWidth: number): readonly number[];
//# sourceMappingURL=swipe-actions.d.ts.map