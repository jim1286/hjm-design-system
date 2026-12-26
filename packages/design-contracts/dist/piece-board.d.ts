import { type CellGridCategoryTone } from "./cell-grid.js";
/**
 * PieceBoard (2026-12-25 Utilverse parts: block puzzles, sliding cars, formations and room plans were drawn with buttons,
 * because a mini-app may not read a touch). A board of square cells with pieces dragged on it, and a tray of pieces not
 * on it yet. A free board is the same board with many small cells: one coordinate, one callback, one stored form. The
 * product owns the rules and the state; this file only turns points into cells.
 */
export declare const pieceBoardRecipe: {
    /** Beyond 40 a cell on a phone is under 9pt, which a finger cannot choose. */
    readonly cells: {
        readonly min: 1;
        readonly max: 40;
    };
    /** Cells narrower than this are not drawn one by one: the gaps would be as strong as the cells. */
    readonly minDrawnCell: 16;
    readonly maxWidth: 520;
    /** A finger that moved less than this pressed the piece. */
    readonly slop: 6;
    readonly lift: {
        /** The piece stands this far above the finger, so the finger never covers where it lands. */
        readonly clearance: 24;
        /** A board piece at least this tall shows around the finger and keeps the point it was held by. */
        readonly belowHeight: number;
        /** Lift and growth finish over this much travel. Driven by the finger, not a clock, so nothing plays under it. */
        readonly travel: 24;
    };
    /** How far off, in cells, a place may be and still be chosen when the nearest one is taken. */
    readonly reach: 0.75;
    /** An arrow press crosses the board in about this many presses; a fine board moves several cells at once. */
    readonly arrowPresses: 12;
    readonly tray: {
        readonly piece: 72;
        readonly minSlot: 44;
        readonly padding: 8;
        readonly gap: 8;
        readonly offset: 12;
    };
    /** Between the board and the buttons that stand in for a drag. */
    readonly controlsGap: 12;
    readonly touch: 44;
    readonly frame: {
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceAlt";
            alpha?: number;
        }>;
        readonly plain: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly radius: "lg";
        readonly gap: "xxs";
    };
    readonly cell: {
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
    };
    /** Largest corner as a share of a cell: one tile, or a piece drawn whole. The frame's inner radius caps both. */
    readonly corner: {
        readonly tile: number;
        readonly whole: number;
    };
    readonly neutral: {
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
    };
    readonly text: {
        readonly regular: "bodyLarge";
        readonly compact: "label";
        readonly compactBelow: 36;
    };
    readonly marked: {
        readonly opacity: 0.2;
        readonly content: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
    /**
     * Two lines, ink outside and surface inside: the place can lie on a piece of any tone (`allowOverlap`), and one line of
     * the brand colour fell to 1.0:1 on a category fill. Whatever is below, one of the two stands out.
     */
    readonly landing: {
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
    /** The arrow buttons' place when the piece may not go there. Dashed, so the difference is not a colour. */
    readonly blocked: {
        readonly line: "dashed";
    };
    readonly picked: {
        readonly border: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly width: 2;
    };
    readonly dragged: {
        readonly elevation: "floating";
    };
    readonly disabled: {
        readonly opacity: 0.5;
    };
    readonly settle: "settle";
};
export type PieceBoardTone = "neutral" | "brand" | CellGridCategoryTone;
/** Zero-based, from the top left. */
export type PieceBoardPlace = Readonly<{
    column: number;
    row: number;
}>;
export type PieceBoardPiece = Readonly<{
    id: string;
    /** Screen-reader name ("red car", "goalkeeper Kim"). The board adds where it stands. */
    accessibilityLabel: string;
    /** Top-left cell of the piece on the board, or `null` in the tray. */
    at: PieceBoardPlace | null;
    /** Cells it covers. Default 1 × 1. Swap them to turn a piece. */
    width?: number;
    height?: number;
    /** A piece made of tiles, one string a row, `#` a tile and anything else empty: `["#.", "##"]`. Replaces width/height. */
    shape?: readonly string[];
    /** Default `"brand"`. */
    tone?: PieceBoardTone;
    /** Short text on the piece. `renderPiece` can draw an icon instead. */
    text?: string;
    /** A disc: a player, a counter. */
    round?: boolean;
    /** Slides along one line only and stops at whatever stands in the way. */
    axis?: "x" | "y";
    /** Cannot be moved. It is not dimmed, unlike a `disabled` board. */
    locked?: boolean;
}>;
export type PieceBoardCell = Readonly<{
    column: number;
    row: number;
    tone?: PieceBoardTone;
    text?: string;
}>;
export type PieceBoardInput = Readonly<{
    columns: number;
    rows: number;
    pieces: readonly PieceBoardPiece[];
    filled?: readonly PieceBoardCell[] | undefined;
    marked?: readonly PieceBoardCell[] | undefined;
    allowOverlap?: boolean | undefined;
}>;
type Point = Readonly<{
    x: number;
    y: number;
}>;
type Box = Readonly<{
    x: number;
    y: number;
    width: number;
    height: number;
}>;
type PieceSize = Pick<PieceBoardPiece, "shape" | "width" | "height">;
export type ResolvedPieceBoardPiece = Readonly<{
    id: string;
    accessibilityLabel: string;
    at: PieceBoardPlace | null;
    width: number;
    height: number;
    tone: PieceBoardTone;
    text: string | undefined;
    round: boolean;
    axis: "x" | "y" | null;
    locked: boolean;
    /** Offsets of the covered cells. */
    tiles: readonly PieceBoardPlace[];
    /** Drawn as separate tiles, the way `filled` cells are, so a placed block does not change its look. */
    tiled: boolean;
    source: PieceBoardPiece;
}>;
export type ResolvedPieceBoardCell = PieceBoardCell & Readonly<{
    tone: PieceBoardTone;
}>;
export type ResolvedPieceBoard = Readonly<{
    columns: number;
    rows: number;
    allowOverlap: boolean;
    pieces: readonly ResolvedPieceBoardPiece[];
    filled: readonly ResolvedPieceBoardCell[];
    marked: readonly ResolvedPieceBoardCell[];
    /** What was corrected, for a development warning. */
    problems: readonly string[];
}>;
export declare const samePieceBoardPlace: (a: PieceBoardPlace | null, b: PieceBoardPlace | null) => boolean;
/** The cells a piece covers with its top left at `at`: what a product adds to `filled` once a block is placed. */
export declare function pieceBoardCells(piece: PieceSize, at: PieceBoardPlace): PieceBoardPlace[];
/**
 * Throws where a number or an id would come to mean something else (another column count, two pieces with one id: `onMove`
 * could not say which). Anything that only misplaces or miscolours one thing is corrected and reported in `problems`.
 */
export declare function resolvePieceBoard(input: PieceBoardInput): ResolvedPieceBoard;
export declare function pieceBoardFits(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, at: PieceBoardPlace): boolean;
/** First and last cell a sliding piece reaches without passing over anything. Walked cell by cell, so speed cannot skip one. */
export declare function pieceBoardSlideRange(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece): readonly [number, number] | null;
export type PieceBoardTray = Readonly<{
    slots: readonly (string | null)[]; /** Longest side in cells: of this deal, and ever. */
    deal: number;
    most: number;
}>;
export declare const emptyPieceBoardTray: PieceBoardTray;
/** Answers `previous` itself when nothing changed, so a renderer may keep the answer while rendering. */
export declare function resolvePieceBoardTray(previous: PieceBoardTray, board: ResolvedPieceBoard, reserve?: number): PieceBoardTray;
export type PieceBoardLayout = Readonly<{
    cell: number;
    gap: number;
    pitch: number;
    padding: number;
    /** Whether each cell is drawn as its own plate. */
    drawsCells: boolean;
    board: Box;
    tray: Box | null;
    slotBoxes: readonly Box[];
    trayScale: number;
    height: number;
}>;
/** Everything is placed in one area `width` wide: the board on top, centred, and the tray under it. Null until measured. */
export declare function resolvePieceBoardLayout(input: Readonly<{
    board: ResolvedPieceBoard;
    tray: PieceBoardTray;
    showTray: boolean;
    surface: "cells" | "plain";
    width: number;
    height?: number | undefined;
}>): PieceBoardLayout | null;
export type PieceBoardRest = Readonly<{
    x: number;
    y: number;
    scale: number;
    width: number;
    height: number;
}>;
/** Where a piece stands when nobody holds it. `width`/`height` are full size; `scale` shrinks it from its top left. */
export declare function resolvePieceBoardRest(layout: PieceBoardLayout, tray: PieceBoardTray, piece: ResolvedPieceBoardPiece): PieceBoardRest;
/**
 * The piece under a finger, the last drawn first. `near` also takes the closest movable piece whose 44pt target the finger
 * is in, and a whole tray slot; a locked piece exactly under the finger still answers for itself. `exact` is for a second
 * tap, which says where the picked piece goes: on a fine board the 44pt target of the next piece covers the free cells
 * around it.
 */
export declare function findPieceBoardPiece(board: ResolvedPieceBoard, layout: PieceBoardLayout, tray: PieceBoardTray, at: Point, reach: "near" | "exact"): ResolvedPieceBoardPiece | null;
export type PieceBoardGrab = Readonly<{
    x: number;
    y: number;
    scale: number;
    lifts: boolean;
}>;
export declare function grabPieceBoardPiece(piece: ResolvedPieceBoardPiece, rest: PieceBoardRest, at: Point): PieceBoardGrab;
export type PieceBoardDrag = Readonly<{
    x: number;
    y: number;
    scale: number; /** Top left at full size, which the landing is read from. */
    origin: Point;
}>;
/** Where the held piece is drawn. `travel` is the farthest the finger has been from its start, so coming back does not drop the lift. */
export declare function resolvePieceBoardDrag(input: Readonly<{
    board: ResolvedPieceBoard;
    layout: PieceBoardLayout;
    piece: ResolvedPieceBoardPiece;
    rest: PieceBoardRest;
    grab: PieceBoardGrab;
    start: Point;
    finger: Point;
    travel: number;
}>): PieceBoardDrag;
export type PieceBoardCanPlace = (id: string, at: PieceBoardPlace) => boolean;
/** Places to try for a piece drawn at `origin`, nearest first. Empty when its middle is off the board. */
export declare function pieceBoardCandidates(board: ResolvedPieceBoard, layout: PieceBoardLayout, piece: ResolvedPieceBoardPiece, origin: Point): PieceBoardPlace[];
/** Its own place always counts as open: a piece put back is not a move. */
export declare function choosePieceBoardPlace(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, candidates: readonly PieceBoardPlace[], canPlace?: PieceBoardCanPlace): PieceBoardPlace | null;
/**
 * Where a picked piece goes for a tap: centred on the tap and always over the tapped cell. A drag shows its landing before
 * the finger lifts and may slip to the next cell; a tap shows nothing first, so a tap on a refused cell moves nothing.
 */
export declare function pieceBoardTapPlace(board: ResolvedPieceBoard, layout: PieceBoardLayout, piece: ResolvedPieceBoardPiece, at: Point, canPlace?: PieceBoardCanPlace): PieceBoardPlace | null;
/** Where the arrow buttons start: the piece's own place, or the first open one from the top left. */
export declare function firstPieceBoardPlace(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, canPlace?: PieceBoardCanPlace): PieceBoardPlace;
export type PieceBoardStep = "up" | "left" | "down" | "right";
/** One press of an arrow. A fine board moves several cells a press, or crossing it would take forty. */
export declare function stepPieceBoardPlace(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, from: PieceBoardPlace, step: PieceBoardStep): PieceBoardPlace;
/** Texts of the filled and marked cells a piece would cover at `at` ("exit"), for whoever moves it by ear. */
export declare function pieceBoardPlaceTexts(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, at: PieceBoardPlace): string[];
export {};
//# sourceMappingURL=piece-board.d.ts.map