/** Moves the photo by the drag's last step. A translation read with another number of fingers has another origin, so it only starts the next step. */
export function panCircularPhoto(photo, last, next) {
    "worklet";
    if (last.pointers !== next.pointers)
        return photo;
    return { zoom: photo.zoom, x: photo.x + next.x - last.x, y: photo.y + next.y - last.y };
}
/**
 * Zooms around the circle's centre: the offset scales with the photo. The zoom may pass its limits a little until release;
 * it is measured from the start, so fingers that return after the limit return the photo too.
 */
export function pinchCircularPhoto(photo, start, scale, maxZoom) {
    "worklet";
    const zoom = Math.min(maxZoom * 1.2, Math.max(0.8, start.zoom * scale / start.scale));
    return { zoom, x: photo.x * zoom / photo.zoom, y: photo.y * zoom / photo.zoom };
}
//# sourceMappingURL=circular-photo-gesture.js.map