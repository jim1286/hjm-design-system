import { expect, it } from "vitest";
import { nodeDiagramRecipe, resolveNodeDiagram, type DiagramEngines } from "../src/node-diagram.js";

const none: DiagramEngines = { tree: () => { throw new Error("tree"); }, layered: () => { throw new Error("layered"); } };
const nodes = ["a", "b", "c"].map((id) => ({ id, label: id }));

it("sends one parent each to the tree, and two parents or a loop to the layered layout", () => {
  expect(() => resolveNodeDiagram(nodes, [{ from: "a", to: "b" }, { from: "a", to: "c" }], "down", none)).toThrow("tree");
  expect(() => resolveNodeDiagram(nodes, [{ from: "a", to: "c" }, { from: "b", to: "c" }], "down", none)).toThrow("layered");
  expect(() => resolveNodeDiagram(nodes, [{ from: "a", to: "b" }, { from: "b", to: "a" }], "down", none)).toThrow("layered");
});

it("refuses what it cannot draw", () => {
  expect(() => resolveNodeDiagram(nodes, [{ from: "a", to: "x" }], "down", none)).toThrow(TypeError);
  expect(() => resolveNodeDiagram(nodes, [{ from: "a", to: "a" }], "down", none)).toThrow(TypeError);
  expect(() => resolveNodeDiagram([...nodes, nodes[0]!], [], "down", none)).toThrow(TypeError);
  expect(() => resolveNodeDiagram(Array.from({ length: nodeDiagramRecipe.maxNodes + 1 }, (_, index) => ({ id: `${index}`, label: "x" })), [], "down", none)).toThrow(RangeError);
  expect(resolveNodeDiagram([], [], "down", none)).toEqual({ width: 0, height: 0, nodes: [], links: [] });
});
