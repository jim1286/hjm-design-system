import { expect, it } from "vitest";
import { THEMES } from "../src/colors.js";
import { contrastRatio } from "../src/palette-contrast.js";
import {
  clampPatternBoardPlace, patternBoardPaths, patternBoardPlaceAt, resolvePatternBoardOverviewCell, resolvePatternBoardPaint, resolvePatternBoardWindowLayout,
  stepPatternBoardPlace, validatePatternBoard,
} from "../src/pattern-board.js";

const pattern = { columns: 40, rows: 40 }, window = { columns: 8, rows: 8 };

it("draws neighbours of one colour as one rectangle, across and down", () => {
  const cells = ["a", "a", null, "a", "a", "b", "b", "b", null];
  expect(Object.fromEntries(patternBoardPaths(cells, 3))).toEqual({ a: "M0 0h2v2h-2z", b: "M2 1h1v1h-1zM0 2h2v1h-2z" });
  expect([...patternBoardPaths(Array(1600).fill("a"), 40)]).toEqual([["a", "M0 0h40v40h-40z"]]);
  expect(patternBoardPaths(Array(1600).fill(null), 40).size).toBe(0);
});

it("covers every cell once", () => {
  let seed = 3;
  const cells = Array.from({ length: 40 * 30 }, () => ["a", "b", null][(seed = (seed * 16807) % 2147483647) % 3] ?? null);
  const drawn: (string | null)[] = Array(cells.length).fill(null);
  for (const [id, path] of patternBoardPaths(cells, 40)) {
    for (const [, x, y, width, height] of path.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)) {
      for (let row = Number(y); row < Number(y) + Number(height); row += 1) for (let column = Number(x); column < Number(x) + Number(width); column += 1) {
        expect(drawn[row * 40 + column]).toBeNull();
        drawn[row * 40 + column] = id;
      }
    }
  }
  expect(drawn).toEqual(cells);
});

it("keeps the window on the pattern", () => {
  expect(clampPatternBoardPlace(pattern, window, { column: -3, row: 99 })).toEqual({ column: 0, row: 32 });
  expect(stepPatternBoardPlace(pattern, window, { column: 30, row: 0 }, 1, 0)).toEqual({ column: 32, row: 0 });
  expect(stepPatternBoardPlace(pattern, window, { column: 8, row: 8 }, 0, 1)).toEqual({ column: 8, row: 12 });
  expect(patternBoardPlaceAt(pattern, window, 4, { x: 80, y: 0 })).toEqual({ column: 16, row: 0 });
});

it("sizes both pictures for a phone", () => {
  const cell = resolvePatternBoardOverviewCell(pattern, 343, 3);
  expect(cell).toBe(4);
  expect(Number.isInteger(resolvePatternBoardOverviewCell({ columns: 30, rows: 37 }, 343, 3) * 3)).toBe(true);
  expect(resolvePatternBoardWindowLayout(window, 343).cellWidth).toBe(38);
  expect(resolvePatternBoardWindowLayout(window, 1000).boardWidth).toBeLessThanOrEqual(520);
});

it("gives a colour an ink, and an outline when it is near the page", () => {
  const paint = (color: string) => resolvePatternBoardPaint({ id: "x", color }, "light", THEMES.light);
  expect(paint("#ffffff")).toMatchObject({ fill: "#ffffff", faint: true });
  expect(contrastRatio(paint("#ffffff").ink, "#ffffff")).toBeGreaterThan(4.5);
  expect(paint("#7a1020")).toMatchObject({ ink: THEMES.light.onStatusFill, faint: false });
  expect(paint("category1").fill).toMatch(/^#/);
});

it("refuses what it cannot draw", () => {
  const good = { label: "도안", columns: 4, rows: 4, cells: Array(16).fill(null), colors: [{ id: "a", color: "#112233" }], windowColumns: 8, windowRows: 8 };
  expect(() => validatePatternBoard(good)).not.toThrow();
  for (const bad of [{ columns: 41 }, { rows: 1 }, { cells: [] }, { windowRows: 3 }]) expect(() => validatePatternBoard({ ...good, ...bad })).toThrow(RangeError);
  for (const colors of [[{ id: "a", color: "red" }], [{ id: "a", color: "#112233" }, { id: "a", color: "#445566" }]]) expect(() => validatePatternBoard({ ...good, colors })).toThrow(TypeError);
});
