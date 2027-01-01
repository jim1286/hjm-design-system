import { type ReactNode } from "react";
/**
 * Buttons listed side by side (`actionGroupRecipe.sideBySide`), as Native's ActionRow: two share the row in equal widths,
 * three or more and large text stack. The `.hjm-action-row` rule paints it; product overlay footers of plain buttons
 * share that rule without this wrapper.
 */
export declare function ActionRow({ capped, lone, confirmFirst, className, children }: Readonly<{
    /** Outside an overlay: no wider than a small dialog, so a pair does not span a wide page. */
    capped?: boolean;
    /** A button on its own: across the row, at its own width, or in its half while the other one is away. */
    lone?: "fill" | "own" | "half";
    /** Stacked, the last button comes first, in the tab order too. */
    confirmFirst?: boolean;
    className?: string;
    children: ReactNode;
}>): import("react").JSX.Element | null;
//# sourceMappingURL=action-row.d.ts.map