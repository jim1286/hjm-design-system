import { type ReactNode } from "react";
import { type RowAction, type SwipeActionsRowSurface } from "@hjmds/design-contracts/components/swipe-actions";
export type { SwipeActionsRowSurface };
export type SwipeActionsProps = {
    rowId: string;
    children: ReactNode;
    label: string;
    actions: readonly RowAction[];
    busy?: boolean;
    /** Share this controlled ID across a list to reveal only one row at a time. */
    openRowId: string | null;
    onOpenRowChange(id: string | null): void;
    /** Name of the row-end more button (before 2026-12-08: the text of a button under the row). */
    actionsLabel: string;
    /**
     * `"assistive"` draws the more button only while the drag is not a way in: reduced motion or a screen reader. For a
     * list whose rows should end clean and whose action has another visible path (the row's own page, a clear-all).
     * Default `"always"`.
     */
    moreButton?: "always" | "assistive";
    onAction(id: string): void | Promise<void>;
    onError(error: unknown): void;
    /** Once each time a drag crosses the open threshold or comes back under it. The row plays the provider's haptic there. */
    onArmedChange?: (armed: boolean) => void;
    /** The surface the row sits on, painted under the row so the tiles never show through. Default `"canvas"`. */
    rowSurface?: SwipeActionsRowSurface;
    /** `false` while the screen is out of focus: no drag, and an open row closes. Default true. */
    active?: boolean;
};
/**
 * SwipeActions (2026-12-08 HJM extension design 2 §2): dragging the row toward its start pulls its end edge in to reveal
 * flat tiles that fill the row height behind it; the row's start stays in place (2026-12-18). Whether it opens is decided from where it is let go (`openRatio`), never the speed; a
 * vertical move first yields to the scroll around it. The row-end more button opens and closes the same tiles without
 * the gesture and is there unless the product asks for `moreButton="assistive"` (WCAG 2.5.7); the actions are also the button's accessibility actions. Nothing runs
 * from the swipe itself: a tile must be pressed.
 */
export declare function SwipeActions(props: SwipeActionsProps): import("react").JSX.Element;
//# sourceMappingURL=swipe-actions.d.ts.map