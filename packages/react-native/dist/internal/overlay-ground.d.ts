import { type ReactNode } from "react";
export type OverlayGroundProps = Readonly<{
    /** The overlay paints the theme's `surface` (RaisedSurfaceContext). */
    raised?: boolean;
    /** The overlay pads its content inline itself (HostInlineInsetContext). */
    padsInline?: boolean;
}>;
/**
 * An overlay is a ground of its own: what the place it was declared in says to its own content does not reach into it,
 * although React context does. Every overlay, and every bare `Modal` here, wraps its content in this one.
 */
export declare function OverlayGround({ raised, padsInline, children }: OverlayGroundProps & Readonly<{
    children: ReactNode;
}>): import("react").JSX.Element;
/**
 * For an overlay that draws the content of the place it was opened from once more (the hold menu's preview): called
 * where the overlay is declared, it dresses that one copy as the original is, inside an OverlayGround that ends the rest.
 */
export declare function useDeclaredLook(): (children: ReactNode) => ReactNode;
//# sourceMappingURL=overlay-ground.d.ts.map