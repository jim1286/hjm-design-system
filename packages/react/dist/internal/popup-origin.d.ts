/**
 * A menu panel is portalled to the end of the page, so its step in the Tab order is the place it was opened from. The menu
 * says where that is; a modal around it asks, to know whether that place is its first or last stop.
 */
export declare function setPopupOrigin(panel: Element, origin: () => HTMLElement | null): void;
/** The menu panel that holds `node`, with the place it was opened from. */
export declare function getPopupOrigin(node: Element | null): Readonly<{
    panel: Element;
    origin: HTMLElement;
}> | null;
//# sourceMappingURL=popup-origin.d.ts.map