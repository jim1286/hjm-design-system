"use client";
import { createContext } from "react";
/**
 * The card face content is drawn on. A `filled` List inside one drops its own face: `padded` cards lend their inset to
 * the rows, a `flush` card has none to lend, so the list keeps its insets. Portals reset it: a sheet opened from a card
 * is not in that card.
 */
export const SurfaceFrameContext = createContext(null);
/**
 * Set by a composition whose Surface is only a place to hold content (OverviewScreen `rows`): it paints nothing, so a ruled
 * or grained canvas continues behind it. The Surface that reads it ends it for what it holds.
 */
export const OpenGroundContext = createContext(false);
//# sourceMappingURL=surface-frame.js.map