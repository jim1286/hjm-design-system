import { expect, it } from "vitest";
import { resolveSceneBackdrop, sceneBackdropRecipe, type SceneBackdropName } from "../src/scene-backdrop.js";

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
