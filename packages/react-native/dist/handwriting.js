import { jsx as _jsx } from "react/jsx-runtime";
import { handwritingRecipe } from "@hjmds/design-contracts/components/handwriting";
import { Text } from "./primitives.js";
/**
 * Nanum Pen Script (SIL OFL 1.1, assets/fonts/NanumPenScript-LICENSE.txt), every Korean syllable, 3.2 MB. Apart from
 * `./fonts`, so only an app that shows handwriting carries it. Register it with the host's font loader:
 *
 *   const [loaded] = useFonts(hjmHandwritingFonts); // expo-font
 */
export const hjmHandwritingFonts = {
    [handwritingRecipe.face]: require("../assets/fonts/NanumPenScript-Regular.ttf"),
};
/** Handwriting (beta): what a person wrote, not the interface. Buttons, labels, numbers to compare and headings stay Text. */
export function Handwriting({ size = handwritingRecipe.defaults.size, ready = true, ...props }) {
    return _jsx(Text, { ...props, variant: size, style: ready ? { ...handwritingRecipe.sizes[size], fontFamily: handwritingRecipe.face, fontWeight: "400", letterSpacing: 0 } : undefined });
}
//# sourceMappingURL=handwriting.js.map