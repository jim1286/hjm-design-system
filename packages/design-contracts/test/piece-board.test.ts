import { describe, expect, it } from "vitest";
import {
  choosePieceBoardPlace, emptyPieceBoardTray, findPieceBoardPiece, firstPieceBoardPlace, grabPieceBoardPiece, pieceBoardCandidates, pieceBoardCells, pieceBoardFits,
  pieceBoardPlaceTexts, pieceBoardSlideRange, pieceBoardTapPlace, resolvePieceBoard, resolvePieceBoardDrag, resolvePieceBoardLayout, resolvePieceBoardRest,
  resolvePieceBoardTray, stepPieceBoardPlace, type PieceBoardInput, type PieceBoardPiece, type PieceBoardPlace,
} from "../src/piece-board.js";

const piece = (id: string, at: readonly [number, number] | null, more: Partial<PieceBoardPiece> = {}): PieceBoardPiece =>
  ({ id, accessibilityLabel: id, at: at && { column: at[0], row: at[1] }, ...more });
function set(input: PieceBoardInput, options: Readonly<{ surface?: "cells" | "plain"; height?: number; reserve?: number; showTray?: boolean }> = {}) {
  const board = resolvePieceBoard(input), tray = resolvePieceBoardTray(emptyPieceBoardTray, board, options.reserve);
  const layout = resolvePieceBoardLayout({ board, tray, showTray: options.showTray ?? tray.slots.length > 0, surface: options.surface ?? "cells", width: 343, height: options.height })!;
  const by = (id: string) => board.pieces.find((entry) => entry.id === id)!;
  return { board, tray, layout, by, rest: (id: string) => resolvePieceBoardRest(layout, tray, by(id)) };
}
/** One touch from the middle of a piece, straight to `finger`. */
function pull(game: ReturnType<typeof set>, id: string, finger: Readonly<{ x: number; y: number }>, canPlace?: (id: string, at: PieceBoardPlace) => boolean) {
  const { board, layout, by } = game, held = by(id), rest = game.rest(id);
  const start = { x: rest.x + rest.width * rest.scale / 2, y: rest.y + rest.height * rest.scale / 2 };
  const drawn = resolvePieceBoardDrag({ board, layout, piece: held, rest, grab: grabPieceBoardPiece(held, rest, start), start, finger, travel: Math.hypot(finger.x - start.x, finger.y - start.y) });
  return { drawn, at: choosePieceBoardPlace(board, held, pieceBoardCandidates(board, layout, held, drawn.origin), canPlace) };
}

describe("PieceBoard input", () => {
  it("throws where a number or an id would mean something else", () => {
    for (const columns of [0, 41, 7.6, Number.NaN]) expect(() => resolvePieceBoard({ columns, rows: 8, pieces: [] })).toThrow(RangeError);
    expect(() => resolvePieceBoard({ columns: 8, rows: 41, pieces: [] })).toThrow(RangeError);
    expect(() => resolvePieceBoard({ columns: 8, rows: 8, pieces: [piece("a", null), piece("a", [1, 1])] })).toThrow(TypeError);
    expect(() => resolvePieceBoard({ columns: 8, rows: 8, pieces: [piece(" ", null)] })).toThrow(TypeError);
  });

  it("corrects and reports the rest", () => {
    const board = resolvePieceBoard({ columns: 8, rows: 8, pieces: [piece("a", [9, -1]), piece("wide", [0, 0], { width: 9 }), piece("tone", null, { tone: "success" as never }), piece("shape", null, { shape: ["..", ".."], width: 2 })],
      filled: [{ column: 1.4, row: 2.6 }, { column: 8, row: 0 }], marked: [{ column: 0.2, row: 0, tone: "danger" as never }, { column: Number.NaN, row: 0 }] });
    expect(board.pieces.map(({ at, tone, width }) => [at, tone, width])).toEqual([[{ column: 7, row: 0 }, "brand", 1], [null, "brand", 9], [null, "brand", 1], [null, "brand", 2]]);
    expect(board.filled).toEqual([{ column: 1, row: 3, tone: "brand" }]);
    expect(board.marked).toEqual([{ column: 0, row: 0, tone: "brand" }]);
    for (const said of ["outside the cells", "does not fit", "unknown tone \"success\"", "without \"#\"", "filled cell 8, 0 is off", "unknown tone \"danger\"", "marked cell NaN, 0 is off"]) {
      expect(board.problems.filter((problem) => problem.includes(said))).toHaveLength(1);
    }
    expect(resolvePieceBoard({ columns: 8, rows: 8, pieces: [piece("a", [0, 0], { shape: ["#"] })] }).problems).toEqual([]);
  });

  it("gives the cells of a piece, without the empty edges of its shape", () => {
    expect(pieceBoardCells({ shape: ["...", ".#.", ".##"] }, { column: 2, row: 3 })).toEqual([{ column: 2, row: 3 }, { column: 2, row: 4 }, { column: 3, row: 4 }]);
    expect(pieceBoardCells({ width: 2 }, { column: 1, row: 1 })).toEqual([{ column: 1, row: 1 }, { column: 2, row: 1 }]);
  });
});

describe("PieceBoard tray and layout", () => {
  it("keeps the others' slots when one leaves, and answers the same object when nothing changed", () => {
    const deal = (ids: readonly string[]) => resolvePieceBoard({ columns: 8, rows: 8, pieces: ids.map((id) => piece(id, null, { width: 3 })) });
    const first = resolvePieceBoardTray(emptyPieceBoardTray, deal(["a", "b", "c"]), 3);
    const left = resolvePieceBoardTray(first, deal(["a", "c"]), 3);
    expect(left.slots).toEqual(["a", null, "c"]);
    expect(resolvePieceBoardTray(left, deal(["a", "c"]), 3)).toBe(left);
  });

  it("fits the width in whole points and shrinks to a bounded height", () => {
    expect(set({ columns: 8, rows: 8, pieces: [] }).layout).toMatchObject({ cell: 38, pitch: 42, height: 340, board: { x: 1, width: 340 } });
    const bounded = set({ columns: 8, rows: 8, pieces: [piece("a", null)] }, { height: 400 }).layout;
    expect(bounded.height).toBeLessThanOrEqual(400);
    expect(set({ columns: 24, rows: 32, pieces: [] }).layout).toMatchObject({ cell: 14, gap: 0, drawsCells: false });
  });
});

describe("PieceBoard drag", () => {
  const cars = () => set({ columns: 6, rows: 6, pieces: [piece("red", [0, 2], { width: 2, axis: "x" }), piece("truck", [4, 1], { height: 3, axis: "y" })] });

  it("starts without a jump and lifts the piece above the finger", () => {
    const game = set({ columns: 8, rows: 8, pieces: [piece("a", [2, 2])] }), rest = game.rest("a"), start = { x: rest.x + 10, y: rest.y + 30 };
    const grab = grabPieceBoardPiece(game.by("a"), rest, start), common = { board: game.board, layout: game.layout, piece: game.by("a"), rest, grab, start };
    expect(resolvePieceBoardDrag({ ...common, finger: start, travel: 6 })).toMatchObject({ x: rest.x, y: rest.y, scale: 1 });
    expect(resolvePieceBoardDrag({ ...common, finger: { x: 200, y: 200 }, travel: 100 }).y + rest.height).toBe(200 - 24);
  });

  it("slides one line and stops at the car in front, however far one move goes", () => {
    const game = cars();
    expect(pieceBoardSlideRange(game.board, game.by("red"))).toEqual([0, 2]);
    const { drawn, at } = pull(game, "red", { x: 10_000, y: 300 });
    expect(at).toEqual({ column: 2, row: 2 });
    expect(drawn.y).toBe(game.rest("red").y);
  });

  it("takes the next cell when the nearest is taken, and none when all are", () => {
    const { board, layout, by } = set({ columns: 8, rows: 8, pieces: [piece("a", [0, 5]), piece("b", [4, 0])], filled: [{ column: 6, row: 6 }] });
    const origin = (column: number, row: number) => ({ x: layout.board.x + layout.padding + column * layout.pitch, y: layout.padding + row * layout.pitch });
    const choose = (column: number, row: number) => choosePieceBoardPlace(board, by("a"), pieceBoardCandidates(board, layout, by("a"), origin(column, row)));
    expect(choose(3.6, 0)).toEqual({ column: 3, row: 0 });
    expect(choose(4, 0)).toBeNull();
    expect(choose(-0.9, 3)).toEqual({ column: 0, row: 3 });
    expect(pieceBoardCandidates(board, layout, by("a"), origin(-2, 3))).toEqual([]);
  });

  it("asks the game with one place, and never lets overlap reach a filled cell", () => {
    const asked: unknown[] = [], game = set({ columns: 8, rows: 8, pieces: [piece("a", [0, 5]), piece("b", [4, 0])], filled: [{ column: 6, row: 6 }], allowOverlap: true });
    expect(choosePieceBoardPlace(game.board, game.by("a"), [{ column: 4, row: 0 }], (id, at) => { asked.push([id, at]); return true; })).toEqual({ column: 4, row: 0 });
    expect(asked).toEqual([["a", { column: 4, row: 0 }]]);
    expect(pieceBoardFits(game.board, game.by("a"), { column: 6, row: 6 })).toBe(false);
    expect(choosePieceBoardPlace(game.board, game.by("a"), [{ column: 0, row: 5 }], () => false)).toEqual({ column: 0, row: 5 });
  });
});

describe("PieceBoard taps", () => {
  it("takes the whole tray place of a waiting piece on the second tap too", () => {
    const { board, layout, tray } = set({ columns: 8, rows: 8, pieces: [piece("bar", null, { shape: ["####"] })] }, { reserve: 3 }), slot = layout.slotBoxes[0]!;
    // The bar is drawn about 17pt tall in the middle of its place.
    for (const reach of ["near", "exact"] as const) expect(findPieceBoardPiece(board, layout, tray, { x: slot.x + slot.width / 2, y: slot.y + 6 }, reach)?.id).toBe("bar");
  });

  // 343pt / 24 columns: a 14pt cell, so the 44pt target of one player covers the free cells beside another.
  const pitchOf = () => set({ columns: 24, rows: 32, pieces: [piece("gk", [5, 5], { round: true }), piece("df", [8, 5], { round: true })] }, { surface: "plain" });
  const middleOf = ({ layout }: ReturnType<typeof set>, column: number, row: number) => ({ x: layout.board.x + layout.padding + column * layout.pitch + layout.cell / 2, y: layout.padding + row * layout.pitch + layout.cell / 2 });

  it("takes the next cell as a place, not as the piece beside it", () => {
    const game = pitchOf(), { board, layout, tray, by } = game;
    expect(layout.cell).toBe(14);
    const beside = middleOf(game, 7, 5);
    expect(findPieceBoardPiece(board, layout, tray, beside, "near")?.id).toBe("df");
    expect(findPieceBoardPiece(board, layout, tray, beside, "exact")).toBeNull();
    expect(pieceBoardTapPlace(board, layout, by("gk"), beside)).toEqual({ column: 7, row: 5 });
    expect(pieceBoardTapPlace(board, layout, by("gk"), middleOf(game, 6, 5))).toEqual({ column: 6, row: 5 });
    expect(findPieceBoardPiece(board, layout, tray, middleOf(game, 8, 5), "exact")?.id).toBe("df");
  });

  it("does not slip to a neighbour of a refused cell", () => {
    const game = set({ columns: 8, rows: 8, pieces: [piece("a", [0, 0])], filled: [{ column: 5, row: 5 }] }), at = middleOf(game, 5, 5);
    expect(pieceBoardTapPlace(game.board, game.layout, game.by("a"), { x: at.x + 14, y: at.y })).toBeNull();
  });

  it("has no hole between two tiles of a shape, but its empty cell is a place", () => {
    const game = set({ columns: 8, rows: 8, pieces: [piece("l", [2, 2], { shape: ["#.", "##"] })] }), { board, layout, tray } = game, tile = middleOf(game, 2, 2);
    expect(findPieceBoardPiece(board, layout, tray, { x: tile.x, y: tile.y + layout.pitch / 2 }, "exact")?.id).toBe("l");
    expect(findPieceBoardPiece(board, layout, tray, middleOf(game, 3, 2), "exact")).toBeNull();
  });

  it("moves a sliding piece only along its own line", () => {
    const game = set({ columns: 6, rows: 6, pieces: [piece("red", [0, 2], { width: 2, axis: "x" })] });
    expect(pieceBoardTapPlace(game.board, game.layout, game.by("red"), middleOf(game, 5, 2))).toEqual({ column: 4, row: 2 });
    expect(pieceBoardTapPlace(game.board, game.layout, game.by("red"), middleOf(game, 5, 4))).toBeNull();
  });
});

describe("PieceBoard arrows", () => {
  it("starts at the first open place and stays inside the board and the slide", () => {
    const { board, by } = set({ columns: 24, rows: 32, pieces: [piece("a", null), piece("car", [3, 0], { axis: "x" })], filled: [{ column: 0, row: 0 }] });
    expect(firstPieceBoardPlace(board, by("a"))).toEqual({ column: 1, row: 0 });
    expect(stepPieceBoardPlace(board, by("a"), { column: 1, row: 0 }, "left")).toEqual({ column: 0, row: 0 });
    expect(stepPieceBoardPlace(board, by("a"), { column: 1, row: 0 }, "right")).toEqual({ column: 3, row: 0 });
    expect(stepPieceBoardPlace(board, by("car"), { column: 3, row: 0 }, "down")).toEqual({ column: 3, row: 0 });
  });

  it("names the texts under the whole piece once", () => {
    const { board, by } = set({ columns: 8, rows: 8, pieces: [piece("a", null, { width: 2 })], filled: [{ column: 1, row: 0, text: "wall" }], marked: [{ column: 0, row: 0, text: "exit" }, { column: 1, row: 0, text: "exit" }, { column: 2, row: 0, text: "far" }] });
    expect(pieceBoardPlaceTexts(board, by("a"), { column: 0, row: 0 })).toEqual(["wall", "exit"]);
  });
});
