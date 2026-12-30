import { describe, expect, it } from "vitest";
import { rangeBarRecipe, resolveRangeBar, type RangeBarDescriptor } from "../src/range-bar.js";

const range = (over: Partial<RangeBarDescriptor> = {}) => resolveRangeBar({ label: "월요일, 최저 2도, 최고 6도", domain: { min: 0, max: 10 }, low: 2, high: 6, ...over });

describe("RangeBar", () => {
  it("places the values on the shared scale, negative ones included", () => {
    expect(range()).toEqual({ low: 0.2, high: 0.6, marker: null });
    expect(range({ domain: { min: -10, max: 10 }, low: -5, high: 0, marker: -10 })).toEqual({ low: 0.25, high: 0.5, marker: 0 });
  });
  it("gives one place to equal values and the middle to a scale without length", () => {
    expect(range({ low: 5, high: 5 })).toMatchObject({ low: 0.5, high: 0.5 });
    expect(range({ domain: { min: 4, max: 4 }, low: 4, high: 4, marker: 9 })).toEqual({ low: 0.5, high: 0.5, marker: 0.5 });
  });
  it("cuts values at the ends of the scale", () => {
    expect(range({ low: -5, high: 15 })).toMatchObject({ low: 0, high: 1 });
    expect(range({ low: 12, high: 15 })).toMatchObject({ low: 1, high: 1 });
    expect(range({ marker: 20 }).marker).toBe(1);
    expect(range({ marker: -20 }).marker).toBe(0);
  });
  it("keeps a marker that is on the scale but outside the range where it is", () => {
    expect(range({ marker: 9 }).marker).toBe(0.9);
  });
  it("rejects reversed pairs, numbers that are not finite and an empty label", () => {
    expect(() => range({ low: 7, high: 6 })).toThrow(RangeError);
    expect(() => range({ domain: { min: 10, max: 0 } })).toThrow(RangeError);
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => range({ low: bad })).toThrow(RangeError);
      expect(() => range({ high: bad })).toThrow(RangeError);
      expect(() => range({ marker: bad })).toThrow(RangeError);
      expect(() => range({ domain: { min: bad, max: 10 } })).toThrow(RangeError);
      expect(() => range({ domain: { min: 0, max: bad } })).toThrow(RangeError);
    }
    expect(() => range({ domain: { min: -Number.MAX_VALUE, max: Number.MAX_VALUE } })).toThrow(RangeError);
    expect(() => range({ label: " " })).toThrow(TypeError);
  });
  it("leaves room for the round ends and the marker at both ends of the scale", () => {
    expect(rangeBarRecipe.inset).toBeGreaterThanOrEqual(rangeBarRecipe.cap);
    expect(rangeBarRecipe.inset).toBe(rangeBarRecipe.marker.size / 2);
  });
});
