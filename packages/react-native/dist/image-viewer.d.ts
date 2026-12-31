import { type ReactNode } from "react";
import { type ModalProps } from "react-native";
import { type ImageViewerDismissDetail } from "./internal/viewer-dismissal.js";
import { type ImageViewerInspection } from "./internal/image-inspection.js";
export type { ImageViewerInspection } from "./internal/image-inspection.js";
export { ImageViewerTrigger, type ImageViewerTriggerProps } from "./internal/image-viewer-trigger.js";
export { CircularPhotoCropper, type CircularPhotoCropperProps } from "./internal/circular-photo-cropper.js";
export type ImageViewerItem = {
    id: string;
    uri: string;
    /** The photo's name: what a screen reader says, and the line under the photo unless `caption` says otherwise. */
    label: string;
    /** The line under the photo. Omitted, `label` is drawn; null draws none, for photos whose name says nothing to a sighted reader. */
    caption?: string | null;
    width?: number;
    height?: number;
};
export type ImageViewerImageStatus = "loading" | "ready" | "error";
export type ImageViewerImageRenderProps = Readonly<{
    item: ImageViewerItem;
    width: number;
    height: number;
    /** Product host readiness: Expo hosts can use onDisplay instead of onLoad. */
    onReady: () => void;
    onError: () => void;
}>;
export type ImageViewerImageStatusEvent = Readonly<{
    item: ImageViewerItem;
    status: ImageViewerImageStatus;
}>;
export type ImageViewerProps = {
    open: boolean;
    /** Product photo actions, such as reporting; modal framing stays shared. */
    actions?: ReactNode;
    items: readonly ImageViewerItem[];
    initialIndex?: number;
    /** Exact-size review requires positive intrinsic width/height on every item. */
    inspection?: ImageViewerInspection;
    /** The frame, feedback and retry remain HJM-owned; caching/display belong to the host. */
    renderImage?: (props: ImageViewerImageRenderProps) => ReactNode;
    /** Per mounted image, including offscreen pages. Not an export approval or visibility proof. */
    onImageStatusChange?: (event: ImageViewerImageStatusEvent) => void;
    onClose: () => void;
    /**
     * The viewer is gone from the screen; called once for each closing, as Sheet `onDismissComplete`. Focus a field or open
     * another overlay here, not in `onClose`: its window is still up then. Keep the viewer rendered with `open={false}`, or
     * there is nothing left to tell. `left`: another screen is in front by now, so clean up only.
     */
    onDismissComplete?: (detail: ImageViewerDismissDetail) => void;
    /** Called once as the viewer opens, or starts over with other photos, with the photo it starts at; then whenever the photo changes. */
    onIndexChange?: (index: number) => void;
    safeAreaInsets: {
        top: number;
        bottom: number;
        left?: number;
        right?: number;
    };
    /** Default: every orientation the app allows. Allowed orientations still depend on the product manifest and OS rotation lock. */
    supportedOrientations?: ModalProps["supportedOrientations"];
    closeLabel: string;
    previousLabel: string;
    nextLabel: string;
    loadingLabel: string;
    errorLabel: string;
    retryLabel: string;
};
/**
 * Every open is a new session, so it starts at the requested image. Closing lowers `visible` and unmounts once the
 * window is gone: unmounted at once, the window skipped its turn after a menu or question opened from `actions`
 * (useOverlayWindow), and could stay over the next screen with nothing in it.
 */
export declare function ImageViewer(props: ImageViewerProps): import("react").JSX.Element | null;
export type { AttachedPhotoProps, PhotoAttachmentFieldProps, PhotoAttachmentImageHost, PhotoAttachmentLabels, PhotoAttachmentPhoto, PhotoAttachmentViewerLabels } from "./internal/photo-attachment.js";
export declare const PhotoAttachmentField: (props: import("./image-viewer.js").PhotoAttachmentFieldProps) => import("react").JSX.Element;
export declare const AttachedPhoto: ({ photo, label, layoutStyle, ...viewer }: import("./image-viewer.js").AttachedPhotoProps) => import("react").JSX.Element;
//# sourceMappingURL=image-viewer.d.ts.map