/** `left`: the screen that opened the viewer was no longer in front when it finished closing, as Sheet `onDismissComplete`. */
export type ImageViewerDismissDetail = Readonly<{
    left?: true;
}>;
type ViewerDismissal = Readonly<{
    /** What the owner says. */
    open: boolean;
    /** Whether it may be on screen (useOverlayGate). */
    shown: boolean;
    /** Its window is up, or still on its way down. */
    up: boolean;
    mounted: boolean;
    /** Takes the viewer out once its window is gone. */
    unmount: () => void;
    capture: () => () => boolean;
    onDismissComplete: ((detail: ImageViewerDismissDetail) => void) | undefined;
}>;
/** What the viewer's window calls when it is gone. The owner hears it once for each closing. */
export declare function useViewerDismissal(viewer: ViewerDismissal): () => void;
export {};
//# sourceMappingURL=viewer-dismissal.d.ts.map