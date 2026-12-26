/**
 * The card face content is drawn on. A `filled` List inside one drops its own face: `padded` cards lend their inset to
 * the rows, a `flush` card has none to lend, so the list keeps its insets. Portals reset it: a sheet opened from a card
 * is not in that card.
 */
export declare const SurfaceFrameContext: import("react").Context<"padded" | "flush" | null>;
/**
 * Set by a composition whose Surface is only a place to hold content (OverviewScreen `rows`): it paints nothing, so a ruled
 * or grained canvas continues behind it. The Surface that reads it ends it for what it holds.
 */
export declare const OpenGroundContext: import("react").Context<boolean>;
//# sourceMappingURL=surface-frame.d.ts.map