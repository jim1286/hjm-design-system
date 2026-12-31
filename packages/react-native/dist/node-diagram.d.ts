import { type DiagramDirection, type DiagramLink, type DiagramNode } from "@hjmds/design-contracts/components/node-diagram";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { DiagramDirection, DiagramLink, DiagramNode } from "@hjmds/design-contracts/components/node-diagram";
export type NodeDiagramProps = Readonly<{
    /** Accessible name of the whole picture. */
    label: string;
    /** Up to 60. Ids must be unique. Siblings stand in the order they are given. */
    nodes: readonly DiagramNode[];
    /** From the upper node to the lower one. A node may have several above it (two parents, steps that meet). */
    links: readonly DiagramLink[];
    /** `down` for families and organisations, `right` for a short run of steps. */
    direction?: DiagramDirection;
    /** Points at the lower node, for steps. Leave it out where up and down already say it. */
    arrows?: boolean;
    selectedId?: string | null;
    onNodePress?: (id: string) => void;
    /** The spoken text of a node, for example with whom it hangs together. Default: label and detail. */
    describeNode?: (node: DiagramNode) => string;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * NodeDiagram (beta): names in boxes, joined by lines, placed by the component. Wider than the screen it scrolls sideways
 * by itself, beginning with the first node in the middle; its height is its own, so the page scrolls it up and down.
 */
export declare function NodeDiagram({ label, nodes, links, direction, arrows, selectedId, onNodePress, describeNode, layoutStyle }: NodeDiagramProps): import("react").JSX.Element;
//# sourceMappingURL=node-diagram.d.ts.map