import type { CircularPhotoCropState } from "@hjmds/design-contracts/components/image";
/**
 * CircularPhotoCropper's drag and pinch run at the same time on one photo. Each step moves the photo from where it is now
 * and only by what its own gesture did, so neither needs a start position the other could move
 * (2026-12-23: both kept one shared start, which added a drag twice and multiplied a zoom twice).
 *
 * Gesture callbacks run on the UI thread, so both functions carry the "worklet" directive; in node tests it is inert.
 */
export type PhotoPanReading = Readonly<{
    x: number;
    y: number;
    pointers: number;
}>;
/** Moves the photo by the drag's last step. A translation read with another number of fingers has another origin, so it only starts the next step. */
export declare function panCircularPhoto(photo: CircularPhotoCropState, last: PhotoPanReading, next: PhotoPanReading): CircularPhotoCropState;
/** The photo's zoom and the event's scale when the pinch started. Only the pinch changes the zoom, so this start stays true during a drag. */
export type PhotoPinchStart = Readonly<{
    zoom: number;
    scale: number;
}>;
/**
 * Zooms around the circle's centre: the offset scales with the photo. The zoom may pass its limits a little until release;
 * it is measured from the start, so fingers that return after the limit return the photo too.
 */
export declare function pinchCircularPhoto(photo: CircularPhotoCropState, start: PhotoPinchStart, scale: number, maxZoom: number): CircularPhotoCropState;
//# sourceMappingURL=circular-photo-gesture.d.ts.map