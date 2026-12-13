import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it } from "vitest";
import { progressRecipe } from "@hjmds/design-contracts/recipes";
import { Progress } from "../src/feedback.js";
import { HjmNativeProvider } from "../src/provider.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
// Since 2026-12-08 (D1) circular Progress draws through the shared SVG ring: the arc's dash leaves the value's share of
// the circumference, from 12 o'clock clockwise, with butt ends at the recipe diameter and stroke (the half-border ring's
// geometry). The earlier test pinned the half arcs' rotations.
// The svg mock draws named host strings; a string parameter keeps the comparison typed against ElementType.
const host = (name: string) => (node: ReactTestInstance) => node.type === name;

it.each([0, 25, 50, 75, 100] as const)("draws %s percent as the arc's share of the circumference", (value) => {
  act(() => { tree = create(<HjmNativeProvider reducedMotion><Progress shape="circular" label="Upload" value={value} /></HjmNativeProvider>); });
  const diameter = progressRecipe.circular.sizes.medium, stroke = progressRecipe.circular.strokeWidth.medium;
  const circumference = 2 * Math.PI * ((diameter - stroke) / 2);
  const [track, arc] = tree!.root.findAll(host("Circle"));
  expect(track!.props).toMatchObject({ r: (diameter - stroke) / 2, strokeWidth: stroke });
  expect(arc!.props.strokeLinecap).toBe("butt");
  expect(arc!.props.strokeDashoffset).toBeCloseTo(circumference * (1 - value / 100));
  expect(arc!.props.strokeOpacity).toBe(value === 0 ? 0 : 1);
  expect(tree!.root.findAll(host("G"))[0]!.props.rotation).toBe(-90);
  expect(tree!.root.findAll(host("Svg"))[0]!.props).toMatchObject({ width: diameter, height: diameter });
  expect(tree!.root.findAll((node) => typeof node.type === "string").find((node) => node.props.accessibilityRole === "progressbar")?.props.accessibilityValue.now).toBe(value);
});
