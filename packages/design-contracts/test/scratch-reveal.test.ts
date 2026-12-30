import { expect, it } from "vitest";
import { resolveScratchGrid, resolveScratchLabelSize, scratchedCells, scratchPath, scratchRevealRecipe, validateScratchReveal } from "../src/scratch-reveal.js";

it("counts the cells under a finger, all the way between two reported points", () => {
  const grid = resolveScratchGrid(300, 200);
  expect(grid).toMatchObject({ columns: 30, rows: 20, brush: 44 });
  const touch = scratchedCells(grid, { x: 150, y: 100 }, { x: 150, y: 100 });
  // A disc of 44: about 15 cells of 10 by 10.
  expect(touch.length).toBeGreaterThan(10);
  expect(touch.length).toBeLessThan(20);
  const line = scratchedCells(grid, { x: 0, y: 100 }, { x: 300, y: 100 });
  expect(new Set(line.map((cell) => cell % grid.columns)).size).toBe(30);
  expect(new Set(line).size).toBe(line.length);
  // Beside the cover nothing is scratched.
  expect(scratchedCells(grid, { x: -90, y: -90 }, { x: -60, y: 400 })).toEqual([]);
});

it("does not open a small card with one touch", () => {
  const grid = resolveScratchGrid(60, 40);
  const share = scratchedCells(grid, { x: 30, y: 20 }, { x: 30, y: 20 }).length / (grid.columns * grid.rows);
  expect(share).toBeLessThan(scratchRevealRecipe.revealAt / 2);
});

it("draws a dot, then a line, and keeps a long label inside", () => {
  expect(scratchPath([])).toBe("");
  expect(scratchPath([{ x: 1.04, y: 2 }])).toBe("M1,2l0.1,0");
  expect(scratchPath([{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }])).toBe("M1,2L3,4L5,6");
  expect(resolveScratchLabelSize("긁기", { width: 300, height: 200 }, 18)).toBe(18);
  expect(resolveScratchLabelSize("여기를 손가락으로 문질러 보세요", { width: 120, height: 200 }, 18)).toBeLessThan(8);
});

it("refuses an empty label and a share that cannot be reached", () => {
  expect(() => validateScratchReveal({ label: " ", accessibilityLabel: "덮개", revealAt: 0.5 })).toThrow(TypeError);
  for (const revealAt of [0, 1.1, Number.NaN]) expect(() => validateScratchReveal({ label: "덮개", accessibilityLabel: "덮개", revealAt })).toThrow(RangeError);
});
