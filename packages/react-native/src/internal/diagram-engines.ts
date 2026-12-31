import dagre from "@dagrejs/dagre";
import { stratify, tree } from "d3-hierarchy";
import type { DiagramEngines } from "@hjmds/design-contracts/components/node-diagram";

type Row = Readonly<{ id: string; parent: string | null }>;
/** Holds the first row of a forest together while it is laid out; no node of a product can have an empty id and a name. */
const ROOT = "\u0000root";

export const diagramEngines: DiagramEngines = {
  tree(rows, step) {
    const root = stratify<Row>().id(row => row.id).parentId(row => row.id === ROOT ? null : row.parent ?? ROOT)([{ id: ROOT, parent: null }, ...rows]);
    // One step between any two neighbours, cousins too: the boxes already keep a gap, and phones are narrow.
    return tree<Row>().nodeSize([step.across, step.along]).separation(() => 1)(root).descendants().filter(node => node.data.id !== ROOT)
      .map(node => ({ id: node.data.id, across: node.x, along: node.y }));
  },
  layered({ boxes, links, direction, gapAcross, gapAlong }) {
    const graph = new dagre.graphlib.Graph();
    graph.setGraph({ rankdir: direction === "down" ? "TB" : "LR", nodesep: gapAcross, ranksep: gapAlong });
    for (const { id, width, height } of boxes) graph.setNode(id, { width, height });
    for (const { from, to, rows } of links) graph.setEdge(from, to, { minlen: rows });
    dagre.layout(graph);
    return {
      centres: new Map(boxes.map(({ id }) => { const { x, y } = graph.node(id) as { x: number; y: number }; return [id, { x, y }]; })),
      bends: links.map(({ from, to }) => (graph.edge(from, to) as { points: { x: number; y: number }[] }).points),
    };
  },
};
