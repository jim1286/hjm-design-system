import { iconRecipe } from "@hjmds/design-contracts/recipes";
/** A glyph at either end of a field frame. */
export const fieldGlyphSize = iconRecipe.sizes.sm;
/** How far a target reaches past its glyph into the frame's padding, so the glyph ends where the text on the other side begins. */
export function fieldEndOverhang(target, glyph = fieldGlyphSize) {
    return { marginInlineEnd: -(target - glyph) / 2 };
}
//# sourceMappingURL=field-end.js.map