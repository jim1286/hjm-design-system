import { describe, expect, it } from "vitest";
import { THEMES } from "../src/colors.js";
import { contrastRatio } from "../src/palette-contrast.js";

// The PhotoSourceSheet mark is contentBrand on surfaceAccent in both renderers. 2026-10-20 device feedback: the mark
// was hard to tell from its plate. 2026-12-08: the fix for that, a fixed grey plate, is no content background either.
describe("photo source mark on its plate", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`keeps 3:1 in the default ${theme} palette`, () => {
      expect(contrastRatio(THEMES[theme].contentBrand, THEMES[theme].surfaceAccent)).toBeGreaterThanOrEqual(3);
    });
  }
});
