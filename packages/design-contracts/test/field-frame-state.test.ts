import { describe, expect, it } from "vitest";
import { THEMES, withAlpha } from "../src/colors.js";
import { stroke } from "../src/foundations.js";
import { contrastRatio } from "../src/palette-contrast.js";
import { fieldRecipe, resolveFieldFrameState } from "../src/base-recipes.js";

// 2026-12-13 field focus redesign: focus is the brand border role at stroke.focus with a soft halo, invalid outranks it.
describe("resolveFieldFrameState", () => {
  it("rests on the control outline at the resting width with no halo", () => {
    expect(resolveFieldFrameState({ focused: false, invalid: false })).toEqual({
      border: "borderControl", borderWidth: fieldRecipe.borderWidth, halo: null,
    });
  });

  it("draws focus in the brand border role, twice the resting stroke, with a halo", () => {
    expect(resolveFieldFrameState({ focused: true, invalid: false })).toEqual({
      border: "contentBrand", borderWidth: stroke.focus, halo: fieldRecipe.focusHalo,
    });
    expect(stroke.focus).toBeGreaterThan(fieldRecipe.borderWidth);
  });

  it("keeps invalid ahead of focus, and keeps the halo while the invalid field is focused", () => {
    expect(resolveFieldFrameState({ focused: false, invalid: true })).toEqual({
      border: "danger", borderWidth: fieldRecipe.states.invalid.borderWidth, halo: null,
    });
    expect(resolveFieldFrameState({ focused: true, invalid: true })).toEqual({
      border: "danger", borderWidth: fieldRecipe.states.invalid.borderWidth, halo: fieldRecipe.focusHalo,
    });
  });

  // The focused stroke is the focus indicator: it must stand 3:1 off the interior and off its own halo.
  it.each(["light", "dark"] as const)("keeps the focused stroke at 3:1 against the interior and the halo in %s", (theme) => {
    const palette = THEMES[theme];
    for (const state of [fieldRecipe.states.focused, fieldRecipe.states.invalid]) {
      const edge = palette[state.border];
      const interior = palette[fieldRecipe.variants.surface.background];
      expect(contrastRatio(edge, interior)).toBeGreaterThanOrEqual(3);
      const halo = withAlpha(edge, fieldRecipe.focusHalo.opacity).match(/\d+(\.\d+)?/g)!.map(Number);
      const canvas = palette.bg.slice(1).match(/../g)!.map(part => Number.parseInt(part, 16));
      const composited = `#${[0, 1, 2].map(index => Math.round(halo[index]! * halo[3]! + canvas[index]! * (1 - halo[3]!)).toString(16).padStart(2, "0")).join("")}`;
      expect(contrastRatio(edge, composited)).toBeGreaterThanOrEqual(3);
    }
  });
});
