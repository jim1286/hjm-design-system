import { resolveInnerRadius } from "./foundations.js";
import { type AspectRatioValue } from "./aspect-ratio.js";
import { type ColorReference } from "./color-references.js";
import { type ResolvedTheme, type ThemeColors } from "./colors.js";
import type { IconWeight } from "./component-recipes.js";
export type CellGridVariant = "board" | "keypad";
/**
 * Meaning-free classes (puzzle piece kinds, teams), 2026-12-08 HJM extension design 2 §1-4. The fills are the chart
 * series palette in the same order, so a board and a chart beside it never disagree and no new colour is invented;
 * the status tones would read as success/warning/danger.
 */
export type CellGridCategoryTone = "category1" | "category2" | "category3" | "category4" | "category5" | "category6" | "category7" | "category8";
export type CellGridTone = "neutral" | "quiet" | "muted" | "brand" | "success" | "warning" | "danger" | CellGridCategoryTone;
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
export type CellGridContentAppearance = Readonly<{
    color: string;
    size: number;
    strokeWidth: number;
}>;
/** Colour roles of one tone. A null background is not painted (what is behind shows through). */
export type CellGridToneColors = Readonly<{
    background: ColorReference | null;
    content: ColorReference;
    border: ColorReference | null;
}>;
type ToneColors = CellGridToneColors;
export declare const cellGridCategoryTones: readonly ["category1", "category2", "category3", "category4", "category5", "category6", "category7", "category8"];
export declare function isCellGridCategoryTone(tone: CellGridTone): tone is CellGridCategoryTone;
export declare const cellGridRecipe: {
    /** A board beyond 100 cells is a list or a canvas, not a grid of individually announced buttons. */
    readonly maxCells: 100;
    readonly defaults: {
        readonly variant: "board";
        readonly tone: "neutral";
        readonly selectedEdge: "flush";
    };
    readonly variants: {
        readonly board: {
            readonly columns: {
                readonly min: 2;
                readonly max: 10;
            };
            readonly aspectRatio: "square";
            readonly gap: "xxs";
            readonly framed: true;
            readonly minCellWidth: 32;
            readonly minCellHeight: 32;
            readonly textVariant: "bodyLarge";
            readonly radius: "sm";
            /** Outside a frame a neutral plate is sunken so it shows on the canvas; inside the sunken frame it is the surface. */
            readonly neutral: {
                readonly unframed: {
                    readonly background: Readonly<{
                        source: "theme";
                        key: "surfaceAlt";
                        alpha?: number;
                    }>;
                    readonly content: Readonly<{
                        source: "theme";
                        key: "text";
                        alpha?: number;
                    }>;
                    readonly border: null;
                };
                readonly framed: {
                    readonly background: Readonly<{
                        source: "theme";
                        key: "surface";
                        alpha?: number;
                    }>;
                    readonly content: Readonly<{
                        source: "theme";
                        key: "text";
                        alpha?: number;
                    }>;
                    readonly border: null;
                };
            };
            /** An empty place on the board: not painted, so the frame's sunken face (or the canvas) shows through. */
            readonly quiet: {
                readonly background: null;
                readonly content: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly border: null;
            };
        };
        readonly keypad: {
            readonly columns: {
                readonly min: 3;
                readonly max: 5;
            };
            readonly aspectRatio: "landscape";
            readonly gap: "xs";
            readonly framed: false;
            readonly minCellWidth: 44;
            readonly minCellHeight: 56;
            readonly textVariant: "title";
            readonly radius: "md";
            readonly neutral: {
                readonly unframed: {
                    readonly background: Readonly<{
                        source: "theme";
                        key: "surface";
                        alpha?: number;
                    }>;
                    readonly content: Readonly<{
                        source: "theme";
                        key: "text";
                        alpha?: number;
                    }>;
                    readonly border: Readonly<{
                        source: "theme";
                        key: "borderControl";
                        alpha?: number;
                    }>;
                };
                readonly framed: {
                    readonly background: Readonly<{
                        source: "theme";
                        key: "surface";
                        alpha?: number;
                    }>;
                    readonly content: Readonly<{
                        source: "theme";
                        key: "text";
                        alpha?: number;
                    }>;
                    readonly border: Readonly<{
                        source: "theme";
                        key: "borderControl";
                        alpha?: number;
                    }>;
                };
            };
            /**
             * A function key (clear, delete, sign) set apart from the outlined digit keys. Body-colour text so it does not
             * read as switched off (`muted` does); not the ghost button's bare key, which leaves a hole in the key rows.
             * The digit key's own surface with the lighter card hairline (2026-12-23). The pale brand plate before it, chosen
             * because grey plates are out (2026-12-08 owner rule), read as a selected key beside white ones in the iOS captures.
             * A selected key keeps its brand stroke.
             */
            readonly quiet: {
                readonly background: Readonly<{
                    source: "theme";
                    key: "surface";
                    alpha?: number;
                }>;
                readonly content: Readonly<{
                    source: "theme";
                    key: "text";
                    alpha?: number;
                }>;
                readonly border: Readonly<{
                    source: "theme";
                    key: "border";
                    alpha?: number;
                }>;
            };
        };
    };
    readonly tones: {
        readonly muted: {
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceAlt";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "textSub";
                alpha?: number;
            }>;
            readonly border: null;
        };
        readonly brand: {
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
            readonly border: null;
        };
        readonly success: Readonly<{
            background: ColorReference | null;
            content: ColorReference;
            border: ColorReference | null;
        }>;
        readonly warning: Readonly<{
            background: ColorReference | null;
            content: ColorReference;
            border: ColorReference | null;
        }>;
        readonly danger: Readonly<{
            background: ColorReference | null;
            content: ColorReference;
            border: ColorReference | null;
        }>;
    };
    /**
     * Category fills are `resolveDatavizSeriesColor(theme, n − 1)`; the ink is whichever candidate contrasts most. Badge
     * `categoryColor` uses the first two; the third (dark theme canvas) is added because teal `#0d9488` reaches only 4.42:1
     * with either of them. Every fill must reach `minimumContrast` (a contract test checks all 16).
     */
    readonly category: {
        readonly count: 8;
        readonly darkInks: readonly [string, string];
        readonly minimumContrast: 4.5;
    };
    /**
     * Content glyph (renderCell `appearance`): `glyph.md` from the touch-target cell width, `glyph.sm` below it. The stroke
     * is named as an Icon weight that the renderer resolves through `iconRecipe.weights`, as `selectionTreatmentContract`
     * does: reading the number here pulled the component-recipes metadata graph into this granular subpath.
     */
    readonly content: {
        readonly glyphSize: {
            readonly regular: 24;
            readonly compact: 20;
            readonly compactBelow: 44;
        };
        readonly weight: IconWeight;
    };
    readonly frame: {
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceAlt";
            alpha?: number;
        }>;
        readonly radius: "lg";
    };
    /** Neutral outlines (keypad keys) use the default stroke; selection is the strong brand stroke drawn inside the cell. */
    readonly border: {
        readonly width: 1;
    };
    /**
     * On filled tones (`brand`, `category*`) the brand stroke would sit on the same hue as the fill, so a selected filled
     * cell is outlined with its own content ink instead (`cellGridSelectionUsesContent`).
     *
     * `insetBy` is how far inside that ink outline stands with `selectedEdge: "inset"`. On the edge it meets the board
     * frame at about 1.2:1, so the cell only looks 2pt smaller; inside, the fill is on both sides (4.6:1 or more).
     */
    readonly selected: {
        readonly border: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly width: 2;
        readonly insetBy: 2;
    };
    readonly disabled: {
        readonly opacity: 0.5;
    };
    /**
     * Pressing is the most frequent action on a board, so the frequency rule allows only the state layer: it appears at
     * once on press-in and fades on release with `motion.fast`; no size change and no bounce.
     */
    readonly pressed: {
        readonly overlay: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
};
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
type Geometry = Readonly<{
    variant: CellGridVariant;
    columns: number;
    cellCount: number;
    gap: CellGridGap;
    framed: boolean;
    aspectRatio: AspectRatioValue;
}>;
/**
 * Rejects what a renderer cannot draw or announce: column range, cell limit, empty names, duplicate or empty ids, and a
 * keypad nobody can press. `interactive` is whether the grid takes presses at all (default true); a display-only board
 * keeps every other rule (sizes, names), so a preview cell measures like a board cell.
 */
export declare function validateCellGrid(input: Readonly<{
    label: string;
    variant: CellGridVariant;
    columns: number;
    cells: readonly CellGridCellDescriptor[];
    gap: CellGridGap;
    aspectRatio: AspectRatioValue;
    interactive?: boolean;
}>): void;
/**
 * Cell and board size for a measured slot. Cell width is `floor((slot − frame padding × 2 − gap × (columns − 1)) /
 * columns)` — whole points, so no fractional seam opens between cells — and the board is centred in what remains. When
 * the slot's height is bounded (`height` > 0) the board also fits the height: a board keeps its cell ratio and shrinks,
 * a keypad shortens its keys. A cell below the variant minimum (board 32, keypad 44 wide / 52 high) is rejected, or with
 * `belowMinimum: "shrink"` drawn at the size that fits.
 */
export declare function resolveCellGridLayout(input: Geometry & Readonly<{
    width: number;
    height?: number;
    belowMinimum?: "reject" | "shrink";
}>): CellGridLayout;
/**
 * Colours of one cell: shared tones, with `neutral` taken from the variant (and from the frame on a board) and `quiet`
 * from the variant. Category tones are concrete per-theme colours — resolve them with `resolveCellGridCategoryColors`.
 */
export declare function resolveCellGridTone(variant: CellGridVariant, tone: Exclude<CellGridTone, CellGridCategoryTone>, framed: boolean): ToneColors;
/**
 * Fill and ink of a category cell for the active theme. The fill is the chart series colour of the same index; the ink
 * is the candidate (`onStatusFill`, light `text`, dark `bg`) with the highest contrast. Throws when even that is below
 * `cellGridRecipe.category.minimumContrast`, so a palette change cannot ship an unreadable cell.
 */
export declare function resolveCellGridCategoryColors(tone: CellGridCategoryTone, theme: ResolvedTheme, palette: Readonly<ThemeColors>): Readonly<{
    background: string;
    content: string;
}>;
/** Whether a selected cell of this tone is outlined with its own content ink (filled tones) instead of the brand stroke. */
export declare function cellGridSelectionUsesContent(tone: CellGridTone): boolean;
/** Distance from a cell's edge to its selected outline. Only the content-ink outline of a filled tone ever moves inside. */
export declare function resolveCellGridSelectedInset(tone: CellGridTone, edge: CellGridSelectedEdge): number;
/** Glyph size for a cell's content: `glyph.md` (24) from a 44pt-wide cell, `glyph.sm` (20) below. */
export declare function resolveCellGridGlyphSize(cellWidth: number): number;
export {};
//# sourceMappingURL=cell-grid.d.ts.map