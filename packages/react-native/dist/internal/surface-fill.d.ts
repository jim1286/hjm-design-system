/**
 * The colour the nearest card paints, or `null` outside one. A dark theme's card is the lighter `surface` plate
 * (resolveCardLift), so a part that fills itself with the canvas colour to hide what scrolls or overlaps behind it
 * (a pinned table column, a stacked avatar's ring) left a darker box inside the card (2027-01-01 Yajalal, dark).
 * Internal: Surface sets it from its own fill, and overlays and screens clear it with SurfaceFrameContext.
 */
export declare const SurfaceFillContext: import("react").Context<string | null>;
/** What this part stands on: the card around it, else a raised overlay's `surface`, else the canvas. */
export declare function useGroundFill(): string;
//# sourceMappingURL=surface-fill.d.ts.map