import { handwritingRecipe, type HandwritingSize } from "@hjmds/design-contracts/components/handwriting";
import type { ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text, type TextProps } from "./primitives.js";

export type { HandwritingSize } from "@hjmds/design-contracts/components/handwriting";

/**
 * Nanum Pen Script (SIL OFL 1.1, assets/fonts/NanumPenScript-LICENSE.txt), every Korean syllable, 3.2 MB. Apart from
 * `./fonts`, so only an app that shows handwriting carries it. Register it with the host's font loader:
 *
 *   const [loaded] = useFonts(hjmHandwritingFonts); // expo-font
 */
export const hjmHandwritingFonts = {
  [handwritingRecipe.face]: require("../assets/fonts/NanumPenScript-Regular.ttf"),
} as const;

export type HandwritingProps = Pick<TextProps, "tone" | "align" | "numberOfLines" | "accessibilityLabel" | "testID"> & Readonly<{
  children: ReactNode;
  size?: HandwritingSize;
  /** False while the font loads: the same words in the interface font, at its own size. */
  ready?: boolean;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Handwriting (beta): what a person wrote, not the interface. Buttons, labels, numbers to compare and headings stay Text. */
export function Handwriting({ size = handwritingRecipe.defaults.size, ready = true, ...props }: HandwritingProps) {
  return <Text {...props} variant={size} style={ready ? { ...handwritingRecipe.sizes[size], fontFamily: handwritingRecipe.face, fontWeight: "400", letterSpacing: 0 } : undefined} />;
}
