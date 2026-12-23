"use client";

import { createContext } from "react";
import type { buttonRecipe } from "@hjmds/design-contracts/recipes/base";

type ButtonSize = keyof typeof buttonRecipe.sizes;

/** Size a region gives the Buttons a product places in it without one (a Sheet footer: sheetRecipe.footer.button). */
export const ButtonSizeContext = createContext<ButtonSize | null>(null);
