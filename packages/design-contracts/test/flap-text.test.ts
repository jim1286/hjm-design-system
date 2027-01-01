import { expect, it } from "vitest";
import { flapTextRecipe, resolveFlapCells, resolveFlapDelays } from "../src/flap-text.js";

it("pads to the board's length and never cuts a longer value", () => {
  expect(resolveFlapCells("KE", 4)).toEqual(["K", "E", " ", " "]);
  expect(resolveFlapCells("KE017", 4)).toHaveLength(5);
  expect(() => resolveFlapCells("KE", 1.5)).toThrow(RangeError);
});

it("lets only the changed cells fall, one after another from the start", () => {
  expect(resolveFlapDelays([..."07:45"], [..."07:46"])).toEqual([null, null, null, null, 0]);
  expect(resolveFlapDelays([..."09:59"], [..."10:00"])).toEqual([0, 45, null, 90, 135]);
});

it("starts from a blank board and stops adding delay after six cells", () => {
  const delays = resolveFlapDelays([], [..."ABCDEFGHI"]);
  expect(delays[6]).toBe(270);
  expect(delays[8]).toBe(270);
  expect(resolveFlapDelays([], [" ", "1"])).toEqual([null, 0]);
});

it("keeps the largest character at the hero number", () => {
  expect(Math.max(...Object.values(flapTextRecipe.sizes).map(({ fontSize }) => fontSize))).toBeLessThanOrEqual(44);
});
