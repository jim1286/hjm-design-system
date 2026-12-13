import { type ComponentType, type ReactNode } from "react";
/** One presented overlay on a region's stack; the region calls `requestClose` for Android back on the topmost. */
export type OverlayContainmentEntry = Readonly<{
    requestClose: () => void;
}>;
export type OverlayContainment = Readonly<{
    /** Moves its children into the region's layer, keeping the React tree (and so the caller's context). */
    Portal: ComponentType<{
        children: ReactNode;
    }>;
    /**
     * Region edges covered by system UI. The layer, not the window, is the coordinate space, so a region below the
     * host's top bar passes top 0 and only the edges that touch the window pass window insets.
     */
    safeAreaInsets: Readonly<{
        top: number;
        right: number;
        bottom: number;
        left: number;
    }>;
    /**
     * The region's window frame (`measureInWindow`), null until measured. Keyboards report window coordinates; layout
     * that would read the window reads this size instead (useRegionViewport).
     */
    layerFrame: Readonly<{
        y: number;
        width: number;
        height: number;
    }> | null;
    /** Adds a presented overlay to the stack in open order; returns its removal. */
    register(entry: OverlayContainmentEntry): () => void;
    subscribe(listener: () => void): () => void;
    /** Only the topmost overlay takes touches and accessibility; the ones below are inert until it closes. */
    isTopmost(entry: OverlayContainmentEntry): boolean;
    /** Whether the entry is on the stack; an overlay nested in it waits for this before presenting. */
    isOpen(entry: OverlayContainmentEntry): boolean;
}>;
export declare const OverlayContainmentContext: import("react").Context<Readonly<{
    /** Moves its children into the region's layer, keeping the React tree (and so the caller's context). */
    Portal: ComponentType<{
        children: ReactNode;
    }>;
    /**
     * Region edges covered by system UI. The layer, not the window, is the coordinate space, so a region below the
     * host's top bar passes top 0 and only the edges that touch the window pass window insets.
     */
    safeAreaInsets: Readonly<{
        top: number;
        right: number;
        bottom: number;
        left: number;
    }>;
    /**
     * The region's window frame (`measureInWindow`), null until measured. Keyboards report window coordinates; layout
     * that would read the window reads this size instead (useRegionViewport).
     */
    layerFrame: Readonly<{
        y: number;
        width: number;
        height: number;
    }> | null;
    /** Adds a presented overlay to the stack in open order; returns its removal. */
    register(entry: OverlayContainmentEntry): () => void;
    subscribe(listener: () => void): () => void;
    /** Only the topmost overlay takes touches and accessibility; the ones below are inert until it closes. */
    isTopmost(entry: OverlayContainmentEntry): boolean;
    /** Whether the entry is on the stack; an overlay nested in it waits for this before presenting. */
    isOpen(entry: OverlayContainmentEntry): boolean;
}> | null>;
export declare function useOverlayContainment(): OverlayContainment | null;
export type RegionViewport = Readonly<{
    width: number;
    height: number; /** Window-space top of the viewport. */
    y: number;
}>;
/**
 * The space a component treats as "the screen": the nearest OverlayRegion's measured frame inside one, the window
 * otherwise. A mini-app body narrower or shorter than the window broke at window breakpoints and placed toasts and the
 * FAB against the window's edges (2026-12-08). Before its first measurement a region has no size yet; the window, which
 * the region cannot exceed, stands in for that one layout pass, as it already did for these components before they
 * measured themselves.
 */
export declare function useRegionViewport(): RegionViewport;
//# sourceMappingURL=overlay-region-context.d.ts.map