import { describe, expect, it } from "vitest";
import { THEMES, accentFill, ACCENTS } from "../src/colors.js";
import { resolveColorReference } from "../src/color-references.js";
import { collectionItemContract, selectionTreatmentContract } from "../src/component-contracts.js";
import { comboboxRecipe, listRecipe, listRowRecipe, menuRecipe, selectRecipe } from "../src/component-recipes.js";
import { fontWeight, spacing, stroke } from "../src/foundations.js";
import { contrastRatio } from "../src/palette-contrast.js";
import { semanticColors } from "../src/semantic-colors.js";

describe("selection treatments defined once by meaning (2026-12-08)", () => {
  it("declares chosen as a mark only, current as a borderless fill plus weight, active as the brand inset ring", () => {
    expect(selectionTreatmentContract.chosen).toEqual({
      mark: { icon: "check", glyph: "sm", weight: "strong", color: semanticColors.content.brand, gap: spacing.xs },
      multipleMark: "selectionControl",
      reserveBox: true,
    });
    expect(selectionTreatmentContract.current).toEqual({
      background: semanticColors.selection.background,
      content: semanticColors.selection.content,
      labelFontWeight: fontWeight.semibold,
    });
    expect(selectionTreatmentContract.active).toEqual({
      background: semanticColors.canvas,
      ring: { color: semanticColors.border.focus, width: stroke.default, inset: true },
    });
  });

  it("is the one source the row recipes point at", () => {
    // Same object, not a copy: ListRow's check cannot drift from the shared definition.
    expect(listRowRecipe.selectionMark).toBe(selectionTreatmentContract.chosen.mark);
    for (const indicator of [selectRecipe.selectionIndicator, comboboxRecipe.selectionIndicator, menuRecipe.indicator]) {
      expect(indicator).toEqual({ color: selectionTreatmentContract.chosen.mark.color, glyph: selectionTreatmentContract.chosen.mark.glyph });
    }
    expect(selectRecipe.optionLabel).not.toHaveProperty("selectedFontWeight");
  });

  it("keeps the collectionItemContract key names as aliases of the treatment", () => {
    expect(collectionItemContract.selectedBackground).toBe(selectionTreatmentContract.current.background);
    expect(collectionItemContract.highlightedBackground).toBe(selectionTreatmentContract.active.background);
    expect(collectionItemContract.selectedIndicator).toBe(selectionTreatmentContract.chosen.mark.color);
    expect(collectionItemContract.selectedIndicator).toBe(semanticColors.content.brand);
  });

  it("keeps the chosen check at 3:1 non-text contrast on every row background it sits on", () => {
    // A chosen row has no fill of its own, so the check sits on the host: canvas (Sheet, Dialog, popup, the
    // pressed/active canvas fill), a Surface, or a raised filled List card (listRecipe.appearances.filled).
    const hosts = [
      semanticColors.canvas,
      semanticColors.surface.default,
      ...new Set([listRecipe.appearances.filled.background, listRecipe.appearances.filled.raisedBackground]),
    ];
    for (const theme of ["light", "dark"] as const) {
      const palette = { theme: THEMES[theme], statusAccents: ACCENTS[theme], statusAccentFills: accentFill };
      const mark = resolveColorReference(selectionTreatmentContract.chosen.mark.color, palette);
      for (const host of hosts) {
        const background = typeof host === "string" ? THEMES[theme][host as keyof typeof THEMES.light] : resolveColorReference(host, palette);
        expect(contrastRatio(mark, background), `${theme} ${JSON.stringify(host)}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
