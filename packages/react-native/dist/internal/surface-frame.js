import { Children, createContext, Fragment, isValidElement } from "react";
/**
 * Inline padding of the visible card around this content, or `null` when nothing frames it. A `filled` List reads it
 * so two card edges are never nested: inside a Card or Surface it drops its own fill, corner and padding and its rows
 * use the card's padding as their gutter. Overlays and screens set it back to `null`, because their content sits on
 * a ground of its own wherever in the tree they were opened.
 */
export const SurfaceFrameContext = createContext(null);
/**
 * Set by a composition whose Surface is only a place to hold content (OverviewScreen `rows`): it paints nothing, so a ruled
 * or grained canvas continues behind it. The Surface that reads it ends it for what it holds.
 */
export const OpenGroundContext = createContext(false);
/** One separation per surface: a visible shadow or a line, not both. */
export function drawsSurfaceEdge({ bordered, edge, meaningful = false, shadowVisible }) {
    return bordered ?? (edge && (meaningful || !shadowVisible));
}
/** A shadow separates only on a light ground, and only when the profile gives it strength; otherwise a line has to. */
export function shadowSeparates(shadow, theme) {
    return shadow !== null && shadow.opacity > 0 && theme === "light";
}
export const noFrameEdges = { top: 0, bottom: 0 };
/** Set by a List for its first and last item, read by the ListRow in it. */
export const RowFrameEdgesContext = createContext(noFrameEdges);
export const FrameContentContext = createContext(null);
const flatten = (children) => Children.toArray(children).flatMap(child => isValidElement(child) && child.type === Fragment ? flatten(child.props.children) : [child]);
/** `startsBody: false` when something of the card's own (a header) stands above the children. */
export function resolveFrameContent(children, padding, startsBody = true) {
    const items = flatten(children);
    const propsOf = (item) => isValidElement(item) ? item.props : null;
    return { padding, first: startsBody ? propsOf(items[0]) : null, last: propsOf(items.at(-1)) };
}
export function resolveFrameEdges(content, props) {
    return content === null ? noFrameEdges : { top: content.first === props ? content.padding : 0, bottom: content.last === props ? content.padding : 0 };
}
//# sourceMappingURL=surface-frame.js.map