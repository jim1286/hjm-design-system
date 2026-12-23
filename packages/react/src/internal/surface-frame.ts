"use client";

import { createContext } from "react";

/**
 * The card face content is drawn on. A `filled` List inside one drops its own face: `padded` cards lend their inset to
 * the rows, a `flush` card has none to lend, so the list keeps its insets. Portals reset it: a sheet opened from a card
 * is not in that card.
 */
export const SurfaceFrameContext = createContext<"padded" | "flush" | null>(null);
