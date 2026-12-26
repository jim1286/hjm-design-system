import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ListMotionProps = Readonly<{
    /** Row ids in display order, the same ids the `ListMotionRow`s carry. */
    ids: readonly string[];
    /** A List (or other column) whose rows are wrapped in `ListMotionRow`. */
    children: ReactNode;
    motion?: "system" | "none";
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Slides the rows of a short list to their new places after one row is added, removed or moved. Data changes at once; only
 * the picture follows, so a press during the motion acts on the real rows.
 *
 * Fabric may show any commit on its own, so each one has to be a right picture by itself: the render that changes the rows
 * also puts them back where they were. Undoing the new layout from an effect let it show for a frame.
 */
export declare function ListMotion({ ids, children, motion, layoutStyle }: ListMotionProps): import("react").JSX.Element;
export type ListMotionRowProps = Readonly<{
    id: string;
    children: ReactNode;
}>;
export declare function ListMotionRow({ id, children }: ListMotionRowProps): import("react").JSX.Element;
//# sourceMappingURL=list-motion.d.ts.map