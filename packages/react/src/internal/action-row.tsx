import { Children, type ReactNode } from "react";
import { actionGroupRecipe } from "@hjmds/design-contracts/recipes";
import { classNames } from "../internal.js";
import { useOptionalHjmTheme } from "../provider.js";

/**
 * Buttons listed side by side (`actionGroupRecipe.sideBySide`), as Native's ActionRow: two share the row in equal widths,
 * three or more and large text stack. The `.hjm-action-row` rule paints it; product overlay footers of plain buttons
 * share that rule without this wrapper.
 */
export function ActionRow({ capped = false, lone = "fill", confirmFirst = false, className, children }: Readonly<{
  /** Outside an overlay: no wider than a small dialog, so a pair does not span a wide page. */
  capped?: boolean;
  /** A button on its own: across the row, at its own width, or in its half while the other one is away. */
  lone?: "fill" | "own" | "half";
  /** Stacked, the last button comes first, in the tab order too. */
  confirmFirst?: boolean;
  className?: string;
  children: ReactNode;
}>) {
  const textScale = useOptionalHjmTheme()?.environment.textScale ?? 1;
  const buttons = Children.toArray(children);
  if (buttons.length === 0) return null;
  const stacked = textScale >= actionGroupRecipe.sideBySide.stackAtFontScale || buttons.length > 2;
  return <div className={classNames("hjm-action-row", className)} data-stacked={stacked || undefined} data-capped={capped || undefined}
    data-lone={buttons.length === 1 && lone !== "fill" ? lone : undefined} data-confirm-first={confirmFirst || undefined}>
    {stacked && confirmFirst ? [...buttons].reverse() : buttons}
  </div>;
}
