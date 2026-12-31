/**
 * PatternBoard (beta, 2026-12-30 Utilverse parts: a bead, crochet or cross-stitch pattern has up to 1,600 cells, and CellGrid
 * and CellTrace stop at 100 cells and 10 columns because each of theirs is a pressed and announced View). The whole pattern as
 * a small picture, one window of it large enough for a finger, and the row being worked on. The product owns the pattern, the
 * colours and every word; this file turns them into places, paths and colours.
 */
import { type CellGridLayout } from "./cell-grid.js";
import type { ResolvedTheme, ThemeColors } from "./colors.js";
/** Zero-based, from the top left. */
export type PatternBoardPlace = Readonly<{
    column: number;
    row: number;
}>;
export type PatternBoardSize = Readonly<{
    columns: number;
    rows: number;
}>;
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
export declare const patternBoardRecipe: {
    /** Beyond 40 a cell of the whole picture is under 4pt on a phone. */
    readonly size: {
        readonly min: 2;
        readonly max: 40;
    };
    /** Cells along one side of the window. At 10 a cell is about 29pt on a 343pt slot. */
    readonly window: {
        readonly min: 4;
        readonly max: 10;
        readonly default: 8;
    };
    /** On a tablet the window stops growing here. */
    readonly maxWidth: 520;
    /** An arrow moves the window by this share of itself, so half of what was seen stays in sight. */
    readonly step: 0.5;
    readonly overview: {
        readonly side: {
            readonly min: 96;
            readonly max: 200;
        };
        /** Around the picture: room for the window's outline and the row's two marks. */
        readonly inset: 8;
        readonly border: {
            readonly color: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly width: 1;
        };
        /** Two lines, because it lies on a pattern of any colour: one of them stands out. Both are outside the window's cells. */
        readonly window: {
            readonly border: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly inner: Readonly<{
                source: "theme";
                key: "surface";
                alpha?: number;
            }>;
            readonly innerWidth: 1;
        };
        /** Left and right of the current row, not on it: a line around a 4pt row would hide its neighbours. */
        readonly row: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly size: 4;
        };
    };
    readonly cell: {
        /** An empty cell is an outline and never a grey fill. */
        readonly empty: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        /** A fill this close to the page (white thread on a light page) gets the stronger outline. */
        readonly faint: {
            readonly below: 1.5;
            readonly border: Readonly<{
                source: "theme";
                key: "borderControl";
                alpha?: number;
            }>;
        };
        readonly border: 1;
        readonly corner: {
            readonly max: 8;
            readonly share: number;
        };
        readonly text: {
            readonly regular: "bodyLarge";
            readonly compact: "label";
            readonly compactBelow: 36;
        };
    };
    /** Drawn in the middle of the 4pt gap between two rows, so it touches no cell. */
    readonly row: {
        readonly border: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly width: 2;
        readonly outset: 3;
    };
    readonly arrows: {
        readonly size: 44;
        readonly gap: 4;
    };
    /** `overview`: picture to arrows. `window`: both to the window. */
    readonly gaps: {
        readonly overview: 16;
        readonly window: 12;
    };
};
export declare function validatePatternBoard(input: PatternBoardSize & Readonly<{
    label: string;
    cells: readonly (string | null)[];
    colors: readonly PatternBoardColor[];
    windowColumns: number;
    windowRows: number;
}>): void;
/** The window, no larger than the pattern. */
export declare function resolvePatternBoardWindow(pattern: PatternBoardSize, windowColumns: number, windowRows: number): PatternBoardSize;
/** The nearest place whose whole window is on the pattern. */
export declare function clampPatternBoardPlace(pattern: PatternBoardSize, window: PatternBoardSize, at: PatternBoardPlace): PatternBoardPlace;
/** Top row of a window with `row` in its middle, before clamping. */
export declare const centerPatternBoardRow: (window: PatternBoardSize, row: number) => number;
export declare function stepPatternBoardPlace(pattern: PatternBoardSize, window: PatternBoardSize, at: PatternBoardPlace, columns: -1 | 0 | 1, rows: -1 | 0 | 1): PatternBoardPlace;
/** Side of one cell of the whole picture, in whole device pixels: on a fraction, a line of background shows between two colours. */
export declare function resolvePatternBoardOverviewCell(pattern: PatternBoardSize, slotWidth: number, pixelRatio: number): number;
/** The place whose window has a point of the whole picture in its middle. `at` is measured from the picture's own corner. */
export declare function patternBoardPlaceAt(pattern: PatternBoardSize, window: PatternBoardSize, cell: number, at: Readonly<{
    x: number;
    y: number;
}>): PatternBoardPlace;
/** The window is CellGrid's board: the same whole-point cells and gaps, smaller when the slot is narrow. */
export declare function resolvePatternBoardWindowLayout(window: PatternBoardSize, width: number, height?: number): CellGridLayout;
/**
 * The whole pattern as one SVG path a colour, one unit a cell. Neighbours of a colour in a row are one rectangle, and so are
 * equal runs in rows below each other. One path has no seam between its own rectangles, and 1,600 Views become a few shapes.
 */
export declare function patternBoardPaths(cells: readonly (string | null)[], columns: number): ReadonlyMap<string, string>;
export type PatternBoardPaint = Readonly<{
    fill: string;
    ink: string;
    faint: boolean;
    symbol: string | undefined;
}>;
/** Fill of a colour, the ink that reads best on it, and whether it needs an outline to be seen on the page. */
export declare function resolvePatternBoardPaint({ color, symbol }: PatternBoardColor, theme: ResolvedTheme, palette: Readonly<ThemeColors>): PatternBoardPaint;
//# sourceMappingURL=pattern-board.d.ts.map