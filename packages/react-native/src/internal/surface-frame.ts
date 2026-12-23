import { Children, createContext, Fragment, isValidElement, type ReactNode } from "react";

/**
 * Inline padding of the visible card around this content, or `null` when nothing frames it. A `filled` List reads it
 * so two card edges are never nested: inside a Card or Surface it drops its own fill, corner and padding and its rows
 * use the card's padding as their gutter. Overlays and screens set it back to `null`, because their content sits on
 * a ground of its own wherever in the tree they were opened.
 */
export const SurfaceFrameContext = createContext<number | null>(null);

/**
 * Set by a composition whose Surface is only a place to hold content (OverviewScreen `rows`): it paints nothing, so a ruled
 * or grained canvas continues behind it. The Surface that reads it ends it for what it holds.
 */
export const OpenGroundContext = createContext(false);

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

/** Block padding a row shares with the card around it, on the sides where nothing stands between them. */
export type FrameEdges = Readonly<{ top: number; bottom: number }>;
export const noFrameEdges: FrameEdges = { top: 0, bottom: 0 };
/** Set by a List for its first and last item, read by the ListRow in it. */
export const RowFrameEdgesContext = createContext<FrameEdges>(noFrameEdges);

/**
 * The first and last content of a padded card, by the props object React hands to that component. A List compares its own
 * props with them, so a second List deeper in the same card is not taken for the one at the edge. When they do not match
 * the paddings simply add up as before.
 */
type FrameContent = Readonly<{ padding: number; first: unknown; last: unknown }>;
export const FrameContentContext = createContext<FrameContent | null>(null);

const flatten = (children: ReactNode): ReactNode[] => Children.toArray(children).flatMap(child =>
  isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? flatten(child.props.children) : [child]);

/** `startsBody: false` when something of the card's own (a header) stands above the children. */
export function resolveFrameContent(children: ReactNode, padding: number, startsBody = true): FrameContent {
  const items = flatten(children);
  const propsOf = (item: ReactNode) => isValidElement(item) ? item.props : null;
  return { padding, first: startsBody ? propsOf(items[0]) : null, last: propsOf(items.at(-1)) };
}

export function resolveFrameEdges(content: FrameContent | null, props: unknown): FrameEdges {
  return content === null ? noFrameEdges : { top: content.first === props ? content.padding : 0, bottom: content.last === props ? content.padding : 0 };
}
