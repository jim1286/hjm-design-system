import { expect, it } from "vitest";
import { resolveRulerIndex, resolveRulerScale, resolveRulerTick, resolveRulerWindow, rulerPickerRecipe } from "../src/ruler-picker.js";

it("counts decimal steps exactly", () => {
  const scale = resolveRulerScale({ min: 35.5, max: 42, step: 0.1 });
  expect(scale.count).toBe(66);
  expect(scale.valueAt(7)).toBe(36.2);
  expect(scale.valueAt(65)).toBe(42);
  expect(scale.indexOf(36.55)).toBe(11);
  expect(scale.indexOf(-1)).toBe(0);
  expect(scale.indexOf(99)).toBe(65);
});

it("ends at the last whole step and refuses a ruler too fine to aim at", () => {
  const scale = resolveRulerScale({ min: 0, max: 10, step: 3 });
  expect(scale.count).toBe(4);
  expect(scale.valueAt(scale.indexOf(10))).toBe(9);
  expect(() => resolveRulerScale({ min: 0, max: rulerPickerRecipe.maxTicks })).toThrow(RangeError);
});

it("numbers round values and reads the tick under the needle", () => {
  const scale = resolveRulerScale({ min: 35.5, max: 42, step: 0.1 });
  expect([36, 36.5, 36.3].map((value) => resolveRulerTick(scale.ordinalAt(scale.indexOf(value)), 10))).toEqual(["major", "middle", "minor"]);
  expect(resolveRulerIndex(-20, 10)).toBe(0);
  expect(resolveRulerIndex(rulerPickerRecipe.tickGap * 3.4, 10)).toBe(3);
  expect(resolveRulerIndex(9_999, 10)).toBe(9);
});

it("numbers every tenth tick when min lies between two steps", () => {
  const scale = resolveRulerScale({ min: 35.55, max: 60, step: 0.1 });
  const majors = Array.from({ length: scale.count }, (_, index) => index).filter((index) => resolveRulerTick(scale.ordinalAt(index), 10) === "major");
  expect(majors.slice(1).every((index, at) => index - majors[at]! === 10)).toBe(true);
});

it("draws the box and a margin of the longest ruler, not all of it", () => {
  const width = 343;
  const offset = 5_000 * rulerPickerRecipe.tickGap;
  const { first, last } = resolveRulerWindow(offset, width, rulerPickerRecipe.maxTicks);
  expect(first * rulerPickerRecipe.tickGap).toBeLessThanOrEqual(offset - width);
  expect(last * rulerPickerRecipe.tickGap).toBeGreaterThanOrEqual(offset + width);
  expect(last - first).toBeLessThan(200);
  expect(resolveRulerWindow(0, width, 5)).toEqual({ first: 0, last: 4 });
});
