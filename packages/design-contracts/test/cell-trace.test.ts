import { describe, expect, it } from "vitest";
import { resolveCellGridLayout } from "../src/cell-grid.js";
import {
  appendCellTrace, cellBox, cellLine, cellTraceLinePath, linkCells, resolveCellTraceCenter, resolveCellTraceStart, resolveCellTraceSteps, validateCellTrace,
  type CellTraceGeometry,
} from "../src/cell-trace.js";

const boardOf = (columns: number, cellCount: number, width: number): CellTraceGeometry => {
  const layout = resolveCellGridLayout({ variant: "board", columns, cellCount, gap: "xxs", framed: true, aspectRatio: "square", width, belowMinimum: "shrink" });
  return { columns, cellCount, cellWidth: layout.cellWidth, cellHeight: layout.cellHeight, gap: layout.gap, framePadding: layout.framePadding };
};
// 38pt cells, 4pt gap and frame padding: centres 42pt apart from 23.
const board = boardOf(8, 64, 343);
const center = (index: number) => resolveCellTraceCenter(board, index);
const steps = (from: number, to: number) => resolveCellTraceSteps(board, center(from), center(to));

describe("CellTrace touch", () => {
  it("starts in the nearest cell, gaps and frame included, and nowhere past a short last row", () => {
    expect([[0, 0], [43.9, 23], [44, 23], [340, 340]].map(([x, y]) => resolveCellTraceStart(board, { x: x!, y: y! }))).toEqual([0, 0, 1, 63]);
    expect(resolveCellTraceStart(boardOf(3, 8, 343), { x: 340, y: 340 })).toBeNull();
    expect(resolveCellTraceStart(board, { x: Number.NaN, y: 0 })).toBeNull();
  });

  it("takes every cell a fast move passes, in order", () => {
    expect(steps(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(steps(7, 0)).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
    // Near the edge of the row too.
    expect(resolveCellTraceSteps(board, { x: 23, y: 43 }, { x: 317, y: 43 })).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the side cells out of a diagonal that is a little off", () => {
    expect(steps(0, 27)).toEqual([0, 9, 18, 27]);
    const from = center(0), to = center(27);
    expect(resolveCellTraceSteps(board, { x: from.x + 8, y: from.y - 8 }, { x: to.x + 8, y: to.y - 8 })).toEqual([0, 9, 18, 27]);
  });

  it("gives the same cells however the move is cut into reports", () => {
    const from = { x: 20, y: 300 }, to = { x: 310, y: 40 };
    const whole = resolveCellTraceSteps(board, from, to);
    let path: readonly number[] = [];
    for (let part = 0; part < 7; part += 1) {
      const at = (t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
      path = appendCellTrace(path, resolveCellTraceSteps(board, at(part / 7), at((part + 1) / 7)), () => false);
    }
    expect(path).toEqual(whole);
  });

  it("adds nothing outside the board or for a blocked cell, and keeps the same path then", () => {
    expect(resolveCellTraceSteps(board, { x: -50, y: 23 }, { x: -10, y: 60 })).toEqual([]);
    const path = [0, 1];
    expect(appendCellTrace(path, [1, 2], (index) => index === 2)).toBe(path);
    expect(appendCellTrace(path, [1, 2, 3], (index) => index === 2)).toEqual([0, 1, 3]);
  });
});

describe("CellTrace shapes", () => {
  it("boxes the first and last cell whichever corners they are", () => {
    const box = [10, 11, 12, 18, 19, 20, 26, 27, 28];
    for (const path of [[10, 28], [28, 10], [12, 0, 26]]) expect(cellBox(8, path)).toEqual(box);
    expect([cellBox(8, [5]), cellBox(8, [])]).toEqual([[5], []]);
    // It does not know the cell count: on 8 cells in 3 columns, number 8 is not a cell.
    expect(cellBox(3, [1, 6])).toEqual([0, 1, 3, 4, 6, 7]);
    expect(cellBox(3, [5, 7])).toEqual([4, 5, 7, 8]);
  });

  it("straightens to the nearest of eight directions without leaving the board", () => {
    expect([[0, 3], [3, 0], [0, 16], [0, 27], [27, 6]].map((path) => cellLine(8, path))).toEqual([[0, 1, 2, 3], [3, 2, 1, 0], [0, 8, 16], [0, 9, 18, 27], [27, 20, 13, 6]]);
    // 2 down over 5 across is still the row; 3 down is the diagonal.
    expect([cellLine(8, [0, 21]), cellLine(8, [0, 29])]).toEqual([[0, 1, 2, 3, 4, 5], [0, 9, 18, 27]]);
    expect([cellLine(8, [9]), cellLine(8, [])]).toEqual([[9], []]);
  });

  it("links neighbours only, takes the last one off on the way back and stops at a wall", () => {
    expect(linkCells(4, [0, 1, 2, 1])).toEqual([0, 1]);
    expect(linkCells(4, [0, 1, 5, 4, 0, 8])).toEqual([0, 1, 5, 4, 8]);
    // 3 and 4 are next to each other as numbers, not on the board.
    expect(linkCells(4, [3, 4])).toEqual([3]);
    expect([linkCells(4, [0, 5]), linkCells(4, [0, 5], { diagonal: true })]).toEqual([[0], [0, 5]]);
    expect(linkCells(4, [0, 1, 2], { canEnter: (to, from) => !(from === 1 && to === 2) })).toEqual([0, 1]);
    expect(linkCells(4, [])).toEqual([]);
  });

  it("draws through the centres and leaves out what is not on the board", () => {
    expect(cellTraceLinePath(board, [0, 1, 9])).toBe("M23,23L65,23L65,65");
    expect(cellTraceLinePath(board, [0, 64, -1])).toBe("M23,23l0.1,0");
    expect(cellTraceLinePath(board, [])).toBe("");
  });
});

it("rejects what would change the meaning of an index or leave the button unnamed", () => {
  const valid = { label: "판", columns: 10, cells: Array.from({ length: 100 }, (_, index) => ({ id: `c${index}`, accessibilityLabel: `${index}` })), doneLabel: "다 골랐어요" };
  expect(() => validateCellTrace(valid)).not.toThrow();
  expect(() => validateCellTrace({ ...valid, columns: 11 })).toThrow(RangeError);
  expect(() => validateCellTrace({ ...valid, columns: 1 })).toThrow(RangeError);
  expect(() => validateCellTrace({ ...valid, cells: [valid.cells[0]!, valid.cells[0]!] })).toThrow(/unique/);
  expect(() => validateCellTrace({ ...valid, doneLabel: " " })).toThrow(/doneLabel/);
});
