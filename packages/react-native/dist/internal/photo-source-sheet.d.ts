import { type PhotoSource, type PhotoSourceLabels, type PhotoSourceSheetAppearance } from "@hjmds/design-contracts/screen-patterns";
import { type SheetProps } from "../overlays.js";
/** Source choice only: permission, capture, decoding and draft persistence belong to the host. */
export type PhotoSourceSheetProps = Readonly<{
    open: boolean;
    onOpenChange(open: boolean): void;
    onSelect(source: PhotoSource): void;
    labels: PhotoSourceLabels;
    disabled?: boolean;
    cameraAvailable?: boolean;
    /**
     * Removing the current photo (2026-12-07 Utilverse profile photo: "choose a new photo / remove photo"). Pass it only while
     * there is a photo; it needs `labels.remove`. Like a source choice it runs after the sheet has closed, and the host
     * owns the removal request and its failure message.
     */
    onRemove?(): void;
    /** `plain` (default): peer rows with source plates. `filled`: the action-sheet cards, removal alone in the last card. */
    appearance?: PhotoSourceSheetAppearance;
    /** Sheet paint, as Sheet `surface`: `elevated` over a canvas-coloured dark page. */
    surface?: SheetProps["surface"];
}>;
export declare function PhotoSourceSheet({ open, onOpenChange, onSelect, onRemove, labels, disabled, cameraAvailable, appearance, surface }: PhotoSourceSheetProps): import("react").JSX.Element;
//# sourceMappingURL=photo-source-sheet.d.ts.map