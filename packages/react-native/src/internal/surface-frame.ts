import { createContext } from "react";

/**
 * Inline padding of the visible card around this content, or `null` when nothing frames it. A `filled` List reads it
 * so two card edges are never nested: inside a Card or Surface it drops its own fill, corner and padding and its rows
 * use the card's padding as their gutter. Overlays and screens set it back to `null`, because their content sits on
 * a ground of its own wherever in the tree they were opened.
 */
export const SurfaceFrameContext = createContext<number | null>(null);

type EdgeInput = Readonly<{
  /** The caller's explicit choice always wins. */
  bordered?: boolean | undefined;
  /** What the tone asks for when no shadow separates it. */
  edge: boolean;
  /** The border states something (selected, accent) rather than separating the surface from its ground. */
  meaningful?: boolean;
  shadowVisible: boolean;
}>;

/** One separation per surface: a visible shadow or a line, not both. */
export function drawsSurfaceEdge({ bordered, edge, meaningful = false, shadowVisible }: EdgeInput): boolean {
  return bordered ?? (edge && (meaningful || !shadowVisible));
}

/** A shadow separates only on a light ground, and only when the profile gives it strength; otherwise a line has to. */
export function shadowSeparates(shadow: Readonly<{ opacity: number }> | null, theme: "light" | "dark"): boolean {
  return shadow !== null && shadow.opacity > 0 && theme === "light";
}
