/**
 * Whether the keyboard on screen is the nearest OverlayRegion's, for the keyboard-avoiding layouts inside that region.
 * Provided only by a region that sits in a keyboard-avoiding layout (NestedKeyboardOwnersContext): there a field of the
 * region owns the keyboard while it has focus, and any other keyboard belongs to a field outside the region, which the
 * layout around the region meets by lifting its own bottom, so the whole region already ends above it. A screen in the
 * region measuring that keyboard as well (2026-12-17 Utilverse draft page: focus on 바꾸고 싶은 점 under the preview)
 * saw the region's frame from before the outer lift, padded its body by most of the keyboard and squeezed the preview.
 * Null outside a region, and in a region with no avoiding layout around it, whose screens meet every keyboard as at the
 * window.
 */
export type RegionKeyboardOwnership = Readonly<{
    /** True while a field of the region has focus. */
    owns(): boolean;
    /** Called when that changes; returns the unsubscribe. */
    subscribe(listener: () => void): () => void;
}>;
export declare const RegionKeyboardOwnershipContext: import("react").Context<Readonly<{
    /** True while a field of the region has focus. */
    owns(): boolean;
    /** Called when that changes; returns the unsubscribe. */
    subscribe(listener: () => void): () => void;
}> | null>;
/**
 * The store a region provides: its focus events set it, layouts inside read it at each keyboard event. `holds` says
 * whether the field that claimed the keyboard still has focus; a claim whose field lost focus without a blur event
 * (below) owns nothing.
 */
export declare function createRegionKeyboardOwnership(holds: () => boolean): RegionKeyboardOwnership & Readonly<{
    set(focused: boolean): void;
}>;
//# sourceMappingURL=region-keyboard-ownership.d.ts.map