const origins = new WeakMap();
/**
 * A menu panel is portalled to the end of the page, so its step in the Tab order is the place it was opened from. The menu
 * says where that is; a modal around it asks, to know whether that place is its first or last stop.
 */
export function setPopupOrigin(panel, origin) {
    origins.set(panel, origin);
}
/** The menu panel that holds `node`, with the place it was opened from. */
export function getPopupOrigin(node) {
    const panel = node?.closest('[role="menu"]');
    const origin = panel ? origins.get(panel)?.() : null;
    return panel && origin ? { panel, origin } : null;
}
//# sourceMappingURL=popup-origin.js.map