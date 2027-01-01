import { createContext, useContext } from "react";
import { useHjmNativeTheme } from "../provider.js";
import { RaisedSurfaceContext } from "./raised-surface.js";
/**
 * The colour the nearest card paints, or `null` outside one. A dark theme's card is the lighter `surface` plate
 * (resolveCardLift), so a part that fills itself with the canvas colour to hide what scrolls or overlaps behind it
 * (a pinned table column, a stacked avatar's ring) left a darker box inside the card (2027-01-01 Yajalal, dark).
 * Internal: Surface sets it from its own fill, and overlays and screens clear it with SurfaceFrameContext.
 */
export const SurfaceFillContext = createContext(null);
/** What this part stands on: the card around it, else a raised overlay's `surface`, else the canvas. */
export function useGroundFill() {
    const { colors } = useHjmNativeTheme();
    const card = useContext(SurfaceFillContext), raised = useContext(RaisedSurfaceContext);
    return card ?? (raised ? colors.surface : colors.bg);
}
//# sourceMappingURL=surface-fill.js.map