import { expect, it } from "vitest";
import { advanceSceneTime, resolveSceneBackdrop, sceneBackdropRecipe, sceneFrameDue, type SceneBackdropName } from "../src/scene-backdrop.js";

it("gives every named scene one shader, its color and a strength", () => {
  for (const scene of Object.keys(sceneBackdropRecipe.colors) as SceneBackdropName[]) {
    const { shader, color, strength } = resolveSceneBackdrop({ scene });
    expect(shader.match(/float scene\(/g)).toHaveLength(1);
    expect(color).toBe(sceneBackdropRecipe.colors[scene]);
    expect(strength).toBe(sceneBackdropRecipe.strengths.soft);
  }
});

it("refuses a scene it does not have", () => {
  expect(() => resolveSceneBackdrop({ scene: "toString" as SceneBackdropName })).toThrow(TypeError);
});

it("draws at the product's interval and never leaps after a pause", () => {
  expect(sceneFrameDue(16.7, 0)).toBe(true);
  expect(sceneFrameDue(33.3, 50)).toBe(false);
  expect(sceneFrameDue(49.9, 50)).toBe(true);
  expect(advanceSceneTime(4, 50, 50)).toBeCloseTo(4.05);
  expect(advanceSceneTime(4, 60_000, 50)).toBeCloseTo(4.15);
  expect(advanceSceneTime(4, 60_000, 0)).toBeCloseTo(4.05);
  expect(advanceSceneTime(sceneBackdropRecipe.period - 0.01, 50, 50)).toBeCloseTo(0.04);
});
