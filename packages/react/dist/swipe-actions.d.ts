import { type ReactNode } from "react";
import { type RowAction, type SwipeActionsRowSurface } from "@hjmds/design-contracts/components/swipe-actions";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { SwipeActionsRowSurface };
export type SwipeActionsProps = {
    children: ReactNode;
    label: string;
    actions: readonly RowAction[];
    busy?: boolean;
    onAction(id: string): void | Promise<void>;
    onError(error: unknown): void;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * Name of a row-end more button. Given, the actions fold behind it like the app's row (2026-12-08 HJM extension
     * design 2 §2); omitted, the row keeps the always-visible button row under it.
     */
    actionsLabel?: string;
    /** With `actionsLabel`, give all three to keep one row open across a list; omitted, each row opens on its own. */
    rowId?: string;
    openRowId?: string | null;
    onOpenRowChange?(id: string | null): void;
    /** With `actionsLabel`: the surface the row sits on, painted under the row. Default `"canvas"`. */
    rowSurface?: SwipeActionsRowSurface;
};
/**
 * Row actions. Without `actionsLabel` the actions stay a button row under the row: making `actionsLabel` required
 * would break every current caller, so the folded row is opt-in until the user orders the next major, when
 * `actionsLabel` becomes required and the always-visible row goes. The Web has no drag: a pointer drag would compete
 * with text selection and horizontal scroll, and the more button does the same thing.
 */
export declare function SwipeActions(props: SwipeActionsProps): import("react").JSX.Element;
//# sourceMappingURL=swipe-actions.d.ts.map