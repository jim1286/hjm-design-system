import { expect, it } from "vitest";
import { listRowRecipe, validateListRowTrailingAccessory } from "../src/component-recipes.js";
import { semanticColors } from "../src/semantic-colors.js";

it("declares the disclosure accessory and rejects undeclared ones", () => {
  expect(listRowRecipe.defaults.trailingAccessory).toBe("none");
  expect(listRowRecipe.accessories.disclosure).toMatchObject({ icon: "chevronEnd", glyph: "sm" });
  expect(() => validateListRowTrailingAccessory("disclosure")).not.toThrow();
  expect(() => validateListRowTrailingAccessory("chevron")).toThrow(TypeError);
});

it("marks the selected row with a brand check instead of a fill or border (2026-12-08)", () => {
  expect(listRowRecipe.selectionMark).toEqual({ icon: "check", glyph: "sm", weight: "strong", color: semanticColors.content.brand, gap: 8 });
  expect(listRowRecipe.states).not.toHaveProperty("selectedBackground");
});
