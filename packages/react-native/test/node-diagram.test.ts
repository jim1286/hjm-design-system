import { nodeDiagramRecipe, resolveNodeDiagram } from "@hjmds/design-contracts/components/node-diagram";
import { expect, it } from "vitest";
import { diagramEngines } from "../src/internal/diagram-engines.js";

const named = (...ids: string[]) => ids.map((id) => ({ id, label: id }));
const centres = (diagram: ReturnType<typeof resolveNodeDiagram>) => Object.fromEntries(diagram.nodes.map(({ id, x, y }) => [id, { x: x + nodeDiagramRecipe.node.width / 2, y }]));

it("stands a parent over the middle of its children, in the order given", () => {
  const at = centres(resolveNodeDiagram(named("a", "b", "c", "d"), ["b", "c", "d"].map((to) => ({ from: "a", to })), "down", diagramEngines));
  expect(at.a!.x).toBeCloseTo(at.c!.x, 1);
  expect(at.b!.x).toBeLessThan(at.c!.x);
  expect(at.d!.x).toBeGreaterThan(at.c!.x);
});

it("keeps a couple together and gives a second marriage its own height", () => {
  const diagram = resolveNodeDiagram(named("father", "first", "second", "me", "half"), [
    { from: "father", to: "me" }, { from: "first", to: "me" }, { from: "father", to: "half" }, { from: "second", to: "half" },
  ], "down", diagramEngines);
  const at = centres(diagram);
  expect(new Set([at.father!.y, at.first!.y, at.second!.y]).size).toBe(1);
  const bar = (from: string, to: string) => diagram.links.find((link) => link.from === from && link.to === to)!.path.match(/Q\S+ (\S+)/)![1];
  expect(bar("first", "me")).not.toBe(bar("second", "half"));
});
