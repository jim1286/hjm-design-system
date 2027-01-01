import { type ReactNode } from "react";
import type { ButtonProps } from "../actions.js";
/** Children with Fragments opened. Each keeps a key that is unique in the whole list, not only in its own Fragment. */
export declare function flattenActions(children: ReactNode, path?: string): ReactNode[];
/**
 * Buttons listed side by side (`actionGroupRecipe.sideBySide`), as Web's `.hjm-action-row`: two share the row in equal
 * widths, three or more and large text stack.
 */
export declare function ActionRow({ size, capped, lone, confirmFirst, children }: Readonly<{
    /** For the buttons that state none. */
    size?: ButtonProps["size"];
    /** Outside an overlay: no wider than a small dialog, so a pair does not span a wide page. */
    capped?: boolean;
    /** A button on its own: across the row, at its own width, or in its half while the other one is away. */
    lone?: "fill" | "own" | "half";
    /** Stacked, the last button comes first, to the eye and to a screen reader alike. */
    confirmFirst?: boolean;
    children: ReactNode;
}>): import("react").JSX.Element | null;
//# sourceMappingURL=action-row.d.ts.map