// What an OverlayRegion tells the HJM components below it (CONTAINED_OVERLAY_DESIGN, 2026-12-08). Kept apart from the
// overlay presenter so layout components (Grid, DescriptionList, FloatingActionButton, ToastRegion) can read the region's
// size without pulling the presenter and its Modal lifecycle helpers into their import graphs.
import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";
export const OverlayContainmentContext = createContext(null);
export function useOverlayContainment() {
    return useContext(OverlayContainmentContext);
}
/**
 * The space a component treats as "the screen": the nearest OverlayRegion's measured frame inside one, the window
 * otherwise. A mini-app body narrower or shorter than the window broke at window breakpoints and placed toasts and the
 * FAB against the window's edges (2026-12-08). Before its first measurement a region has no size yet; the window, which
 * the region cannot exceed, stands in for that one layout pass, as it already did for these components before they
 * measured themselves.
 */
export function useRegionViewport() {
    const window = useWindowDimensions();
    const frame = useOverlayContainment()?.layerFrame;
    return frame ? { width: frame.width, height: frame.height, y: frame.y } : { width: window.width, height: window.height, y: 0 };
}
//# sourceMappingURL=overlay-region-context.js.map