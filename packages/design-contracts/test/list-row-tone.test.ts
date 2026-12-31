import { expect, it } from "vitest";
import { listRowRecipe } from "../src/component-recipes.js";
import { semanticColors } from "../src/semantic-colors.js";

it("keeps ordinary rows neutral and exposes destructive destination emphasis", () => {
  expect(listRowRecipe.defaults.tone).toBe("default");
  expect(listRowRecipe.tones.default.titleColor).toEqual(listRowRecipe.title.color);
  expect(listRowRecipe.tones.danger.titleColor).toEqual(semanticColors.content.danger);
});

it("draws a done checklist title in the tertiary ink struck through and refuses selected with completed", async () => {
  const { validateListRowCompletion } = await import("../src/component-recipes.js");
  expect(listRowRecipe.completed).toEqual({ titleColor: semanticColors.content.tertiary, titleDecoration: "line-through" });
  expect(() => validateListRowCompletion(undefined, true)).not.toThrow();
  expect(() => validateListRowCompletion(false, undefined)).not.toThrow();
  expect(() => validateListRowCompletion(true, false)).toThrow(/not both/);
});

it("draws textSize large one type step above the regular row text (2026-12-18)", async () => {
  const { typography } = await import("../src/foundations.js");
  const { regular, large } = listRowRecipe.textSizes;
  expect(listRowRecipe.defaults.textSize).toBe("regular");
  expect(regular).toEqual({ title: listRowRecipe.title.textVariant, description: listRowRecipe.description.textVariant, trailing: listRowRecipe.trailing.textVariant });
  for (const slot of ["title", "description", "trailing"] as const) {
    expect(typography[large[slot]].fontSize).toBeGreaterThan(typography[regular[slot]].fontSize);
  }
});

it("reads Text's tones of the same name for the meaning title tones and the value tones (2026-12-20)", async () => {
  const { textRecipe } = await import("../src/component-recipes.js");
  for (const tone of ["danger", "brand", "warning", "success", "info"] as const) {
    expect(listRowRecipe.tones[tone].titleColor).toEqual(textRecipe.tones[tone]);
  }
  expect(Object.keys(listRowRecipe.valueTones).sort()).toEqual(["brand", "danger", "info", "subtle", "success", "warning"]);
  for (const tone of Object.keys(listRowRecipe.valueTones) as (keyof typeof listRowRecipe.valueTones)[]) {
    expect(listRowRecipe.valueTones[tone]).toEqual(textRecipe.tones[tone]);
  }
  // Omitted value tones keep the slot inks.
  expect(listRowRecipe.description.color).toEqual(semanticColors.content.secondary);
  expect(listRowRecipe.trailing.textColor).toEqual(semanticColors.content.secondary);
});
