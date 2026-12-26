import { type ReactNode } from "react";
import { type CellGridContentAppearance } from "@hjmds/design-contracts/components/cell-grid";
import { pieceBoardCells, type PieceBoardCell, type PieceBoardPiece, type PieceBoardPlace, type PieceBoardTone } from "@hjmds/design-contracts/components/piece-board";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export { pieceBoardCells };
export type { PieceBoardCell, PieceBoardPiece, PieceBoardPlace, PieceBoardTone };
export type PieceBoardLabels = Readonly<{
    /** Name of a place, from the same zero-based numbers `onMove` gives: `(at) => `${at.row + 1}행 ${at.column + 1}열``. */
    position: (at: PieceBoardPlace) => string;
    /** The tray, and the button that puts a piece back into it. */
    tray: string;
    /** Said after a place the piece may not take. */
    blocked: string;
    place: string;
    cancel: string;
    up: string;
    down: string;
    left: string;
    right: string;
}>;
export type PieceBoardProps = Readonly<{
    /** Accessible name of the board. Put the state worth hearing in it ("block board, 3 lines cleared"). */
    label: string;
    /** Integers from 1 to 40. Up to 12 for a game of cells; 20 to 40 when pieces should stand almost anywhere. */
    columns: number;
    rows: number;
    /** Later pieces are drawn on top. `at: null` waits in the tray under the board. Ids must be unique. */
    pieces: readonly PieceBoardPiece[];
    /** Cells taken for good: walls, blocks already placed. Nothing lands on them, `allowOverlap` or not. */
    filled?: readonly PieceBoardCell[];
    /** Cells tinted on the floor: a goal, an exit, places a piece may go. They stop nothing. */
    marked?: readonly PieceBoardCell[];
    /** `plain` draws no cells: a pitch, a room. Default `cells`. */
    surface?: "cells" | "plain";
    /** Pieces may stand on other pieces (players side by side, taking a chess piece). Default false. */
    allowOverlap?: boolean;
    /**
     * The rule of the game, asked while the finger moves and once more when it lifts; answer from the current state and
     * change nothing. The board has already kept the piece inside, off `filled` and off other pieces. Omit it when that is
     * the whole rule.
     */
    canPlace?: (id: string, at: PieceBoardPlace) => boolean;
    /** Once, when a piece is let go on a new place. Set the piece's `at` here: without it the piece goes back. */
    onMove: (id: string, at: PieceBoardPlace) => void;
    /** Lets a board piece be dropped on the tray: set its `at` to null. Without it such a piece goes back. */
    onRemove?: (id: string) => void;
    /** Tray places kept even when empty, so the page does not move when the last piece leaves. */
    traySlots?: number;
    /** A tap on the piece already picked, also offered to a screen reader: turn it, edit its name. */
    pieceAction?: Readonly<{
        label: string;
        onPress: (id: string) => void;
    }>;
    labels: PieceBoardLabels;
    /** Replaces a piece's `text`; null keeps it. Spread `appearance` onto a Lucide icon. Not a press target. */
    renderPiece?: (piece: PieceBoardPiece, appearance: CellGridContentAppearance) => ReactNode;
    /** Nothing can be moved now, and the board is dimmed. A piece that is not this person's to move is `locked` instead. */
    disabled?: boolean;
    /** Drawn on the floor of the board, under the pieces, instead of cells. Stretch it to fill. Never pressed or announced. */
    children?: ReactNode;
    /** Canonical layout-only placement. `flex: 1` in a bounded parent shrinks the board to the height that is left. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * PieceBoard (beta): pieces moved with a finger over a board of square cells, from the board or from the tray under it. It
 * owns the touch (internal/owned-touch.tsx), so the page around it stays still. A tap picks a piece and a second tap says
 * where it goes, for whoever cannot drag; for a screen reader or a switch, arrow buttons do the second half.
 */
export declare function PieceBoard({ label, columns, rows, pieces, filled, marked, surface, allowOverlap, canPlace, onMove, onRemove, traySlots, pieceAction, labels, renderPiece, disabled, children, layoutStyle, }: PieceBoardProps): import("react").JSX.Element;
//# sourceMappingURL=piece-board.d.ts.map