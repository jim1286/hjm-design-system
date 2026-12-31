import { describe, expect, it } from "vitest";
import { ACCENTS, THEMES, accentFill } from "../src/colors.js";
import { resolveColorReference } from "../src/color-references.js";
import { semanticColors } from "../src/semantic-colors.js";
import {
  surfaceDefaults,
  surfaceGeometry,
  surfaceRecipe,
} from "../src/base-recipes.js";
import { cardRecipe } from "../src/card.js";
import { stackRecipe, textRecipe } from "../src/component-recipes.js";
import {
  iconButtonRecipe,
  resolveIconButtonPresentation,
} from "../src/icon-button-recipe.js";
import {
  resolveTagPresentation,
  tagRecipe,
} from "../src/tag.js";

describe("cross-platform core normalization", () => {
  it("publishes one set of Text and Stack defaults", () => {
    expect(textRecipe.defaults).toEqual({
      variant: "body",
      tone: "primary",
      emphasis: "regular",
    });
    expect(stackRecipe.defaults).toEqual({
      axis: "block",
      gap: "md",
      align: "stretch",
      justify: "start",
      wrap: false,
    });
    expect(stackRecipe.axes).toEqual({ block: "column", inline: "row" });
  });

  it("makes white Surface boundaries and geometry renderer-neutral", () => {
    expect(surfaceDefaults).toEqual({
      tone: "default",
      padding: "none",
      radius: "lg",
      bordered: false,
    });
    expect(surfaceGeometry.paddings.none).toBe(0);
    expect(surfaceGeometry.paddings.md).toBe(16);
    expect(surfaceGeometry.radii.lg).toBe(16);
    expect(surfaceRecipe.accent).toMatchObject({
      border: "primary",
      background: "bg",
      borderAlpha: 1,
      borderAlways: true,
    });
    expect(surfaceRecipe.subtle.borderAlways).toBe(true);
    // The filled tone is a borderless fill at the shared card corner; a raised one is lifted by its shadow alone.
    expect(surfaceRecipe.raised).toMatchObject({ elevated: true, borderAlways: false });
    expect(surfaceRecipe.filled).toMatchObject({ background: "surface", borderAlways: false, radius: "lg", elevated: false });
    expect(surfaceRecipe[surfaceDefaults.tone].radius).toBe(surfaceDefaults.radius);
  });

  it("defines one Card anatomy above Surface", () => {
    expect(cardRecipe.slots).toEqual([
      "root",
      "media",
      "backgroundMedia",
      "backgroundInteraction",
      "mediaBadges",
      "badges",
      "mediaAction",
      "body",
      "header",
      "leading",
      "title",
      "description",
      "content",
      "actions",
    ]);
    expect(cardRecipe.defaults).toEqual({
      tone: "raised",
      selected: false,
      bordered: true,
      headingLevel: 3,
      badgesAlign: "start",
      badgesPlacement: "body",
      padding: "md",
      textSize: "regular",
    });
    expect(cardRecipe.selectedTone).toBe("selected");
  });

  it("resolves Tag recipe colors for Native without a second tone table", () => {
    const palette = {
      theme: THEMES.light,
      statusAccents: ACCENTS.light,
      statusAccentFills: accentFill,
    };
    expect(resolveTagPresentation("success", palette, "default")).toEqual({
      background: "rgba(6, 95, 70, 0.1)",
      content: ACCENTS.light.success,
      border: "rgba(6, 95, 70, 0.3)",
    });
    // Review E3 (2026-10-17): a borderless canvas plate vanished on the canvas, so neutral Tags draw the default border.
    expect(resolveTagPresentation("neutral", palette).border).toBe(resolveColorReference(semanticColors.border.default, palette));
    expect(tagRecipe.radius).toBe("sm");
  });

  it("defines shared IconButton axes and resolves renderer-neutral colors", () => {
    const palette = {
      theme: THEMES.light,
      statusAccents: ACCENTS.light,
      statusAccentFills: accentFill,
    };
    expect(iconButtonRecipe.defaults).toEqual({
      tone: "ghost",
      size: "medium",
      shape: "rounded",
    });
    expect(iconButtonRecipe.sizes.small).toEqual({
      diameter: 36,
      hitSlop: 4,
      glyph: "sm",
    });
    expect(resolveIconButtonPresentation("ghost", palette)).toEqual({
      background: null,
      content: THEMES.light.textMuted,
      border: null,
    });
    expect(resolveIconButtonPresentation("secondary", palette)).toEqual({
      background: THEMES.light.bg,
      content: THEMES.light.text,
      // The quiet outline: border.control at half strength (2026-12-23).
      border: resolveColorReference(semanticColors.border.controlSubtle, palette),
    });
  });
});
