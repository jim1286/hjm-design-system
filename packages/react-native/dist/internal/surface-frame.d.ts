import { type ReactNode } from "react";
/**
 * Inline padding of the visible card around this content, or `null` when nothing frames it. A `filled` List reads it
 * so two card edges are never nested: inside a Card or Surface it drops its own fill, corner and padding and its rows
 * use the card's padding as their gutter. Overlays and screens set it back to `null`, because their content sits on
 * a ground of its own wherever in the tree they were opened.
 */
export declare const SurfaceFrameContext: import("react").Context<number | null>;
/**
 * Set by a composition whose Surface is only a place to hold content (OverviewScreen `rows`): it paints nothing, so a ruled
 * or grained canvas continues behind it. The Surface that reads it ends it for what it holds.
 */
export declare const OpenGroundContext: import("react").Context<boolean>;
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
export declare function drawsSurfaceEdge({ bordered, edge, meaningful, shadowVisible }: EdgeInput): boolean;
/** A shadow separates only on a light ground, and only when the profile gives it strength; otherwise a line has to. */
export declare function shadowSeparates(shadow: Readonly<{
    opacity: number;
}> | null, theme: "light" | "dark"): boolean;
/** Block padding a row shares with the card around it, on the sides where nothing stands between them. */
export type FrameEdges = Readonly<{
    top: number;
    bottom: number;
}>;
export declare const noFrameEdges: FrameEdges;
/** Set by a List for its first and last item, read by the ListRow in it. */
export declare const RowFrameEdgesContext: import("react").Context<Readonly<{
    top: number;
    bottom: number;
}>>;
/**
 * The first and last content of a padded card, by the props object React hands to that component. A List compares its own
 * props with them, so a second List deeper in the same card is not taken for the one at the edge. When they do not match
 * the paddings simply add up as before.
 */
type FrameContent = Readonly<{
    padding: number;
    first: unknown;
    last: unknown;
}>;
export declare const FrameContentContext: import("react").Context<Readonly<{
    padding: number;
    first: unknown;
    last: unknown;
}> | null>;
/** `startsBody: false` when something of the card's own (a header) stands above the children. */
export declare function resolveFrameContent(children: ReactNode, padding: number, startsBody?: boolean): FrameContent;
export declare function resolveFrameEdges(content: FrameContent | null, props: unknown): FrameEdges;
export {};
//# sourceMappingURL=surface-frame.d.ts.map