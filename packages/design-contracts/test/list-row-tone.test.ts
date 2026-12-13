import { expect, it } from "vitest";
import { listRowRecipe } from "../src/component-recipes.js";
import { semanticColors } from "../src/semantic-colors.js";

it("keeps ordinary rows neutral and exposes destructive destination emphasis", () => {
  expect(listRowRecipe.defaults.tone).toBe("default");
  expect(listRowRecipe.tones.default.titleColor).toEqual(listRowRecipe.title.color);
  expect(listRowRecipe.tones.danger.titleColor).toEqual(semanticColors.content.danger);
});

it("draws a done checklist title in the secondary ink struck through and refuses selected with completed", async () => {
  const { validateListRowCompletion } = await import("../src/component-recipes.js");
  expect(listRowRecipe.completed).toEqual({ titleColor: semanticColors.content.secondary, titleDecoration: "line-through" });
  expect(() => validateListRowCompletion(undefined, true)).not.toThrow();
  expect(() => validateListRowCompletion(false, undefined)).not.toThrow();
  expect(() => validateListRowCompletion(true, false)).toThrow(/not both/);
});
