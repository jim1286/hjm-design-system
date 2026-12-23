import { iconRecipe } from "@hjmds/design-contracts/recipes";
import type { CSSProperties } from "react";

/** A glyph at either end of a field frame. */
export const fieldGlyphSize = iconRecipe.sizes.sm;

/** How far a target reaches past its glyph into the frame's padding, so the glyph ends where the text on the other side begins. */
export function fieldEndOverhang(target: number, glyph: number = fieldGlyphSize): CSSProperties {
  return { marginInlineEnd: -(target - glyph) / 2 };
}
