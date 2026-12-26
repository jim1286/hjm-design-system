import type { ReactNode } from "react";
import { type ViewStyle } from "react-native";
/**
 * Handle over a painted colour (ColorPicker area and bars): white ring for dark colours, dark outline for light ones.
 * The shadow stands outside the clipped fill: iOS drops the shadow of a clipping view, so a white handle on a white bar
 * could not be seen (2026-12-24).
 */
export declare function ColorThumb({ diameter, border, ring, style, children }: {
    diameter: number;
    border: number;
    ring?: string;
    style: ViewStyle;
    children: ReactNode;
}): import("react").JSX.Element;
/** Line inside the rim of a colour surface, drawn over its fill. `radius` is the surface's own. */
export declare function ColorEdge({ color, radius }: {
    color: string;
    radius: number;
}): import("react").JSX.Element;
//# sourceMappingURL=color-thumb.d.ts.map