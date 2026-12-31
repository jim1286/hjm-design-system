import { expect, it } from "vitest";
import { typography } from "../src/foundations.js";
import { handwritingRecipe } from "../src/handwriting.js";

it("sets handwriting larger than the interface text it stands beside, with room for its strokes", () => {
  for (const size of ["body", "title"] as const) {
    const { fontSize, lineHeight } = handwritingRecipe.sizes[size];
    expect(fontSize).toBeGreaterThan(typography[size].fontSize);
    expect(lineHeight / fontSize).toBeGreaterThanOrEqual(1.3);
  }
});
