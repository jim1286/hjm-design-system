import { type ReactNode } from "react";
import { type SortableItem, type SortableLabels, type ReorderIntent } from "@hjmds/design-contracts/components/interaction-adapters";
export type SortableCollectionProps = {
    items: readonly SortableItem[];
    label: string;
    labels: SortableLabels;
    renderItem(item: SortableItem): ReactNode;
    onCommit(intent: ReorderIntent): void;
    onCancel?(): void;
    disabled?: boolean;
    /** Pass route focus when screens remain mounted across tabs; resets GH2 drag state. */
    active?: boolean;
    /**
     * `buttons` (default): grip at the start, the item, the stacked move pair at the end. `handle`: the item, then a
     * quiet grip at the trailing edge, the iOS edit-mode list (2026-12-07 Utilverse home editing, where the move pair made
     * every row twice the height of a list row). One-step moves stay on the grip as adjustable actions for assistive
     * tech. Drag is off under reduced motion, so there `handle` shows the move pair too: it is then the only visible way
     * to reorder. Native only; Web keeps the move pair, which is its keyboard path.
     */
    presentation?: "buttons" | "handle";
};
export declare function SortableCollection(props: SortableCollectionProps): import("react").JSX.Element;
//# sourceMappingURL=sortable.d.ts.map