import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
vi.mock("react-native-svg", async (importOriginal) => {
  const { View } = await import("react-native");
  return { ...(await importOriginal<Record<string, unknown>>()), default: View, Circle: View, ClipPath: View, Defs: View, G: View, Line: View, LinearGradient: View, Path: View, Rect: View, Stop: View, Text: View };
});
import { BarChart, LineChart } from "../src/chart.js";
import { HjmNativeProvider } from "../src/provider.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer;
afterEach(() => { act(() => tree?.unmount()); vi.unstubAllGlobals(); });
const props = { accessibilityLabel: "Actual", formatValue: String, missingLabel: "—" };
const data = (values: number[]) => [{ id: "s", label: "S", values }];
const chart = () => tree.root.findByType(View);
const layout = () => act(() => tree.root.find(node => node.props.accessibilityRole === "adjustable" && node.props.onLayout).props.onLayout({ nativeEvent: { layout: { width: 320 } } }));
// Frames are React renders (useChartMotion): what a frame draws is read from the host props.
const lines = () => tree.root.findAll(node => typeof node.type === "string" && typeof node.props.d === "string" && node.props.fill === "none").map(node => node.props.d as string);
const bars = () => tree.root.findAll(node => typeof node.type === "string" && node.props.rx !== undefined && node.props.width !== undefined)
  .map(node => ({ x: node.props.x as number, width: node.props.width as number, height: node.props.height as number, opacity: node.props.opacity as number }));
function frameClock() {
  let next = 0, now = 0; const frames = new Map<number, ((time: number) => void)>();
  vi.stubGlobal("requestAnimationFrame", (callback: ((time: number) => void)) => { frames.set(++next, callback); return next; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  return { frames, step(ms: number) { now += ms; const callbacks = [...frames.values()]; frames.clear(); act(() => callbacks.forEach(callback => callback(now))); } };
}
it("morphs period paths frame by frame and settles exactly on the latest data", () => {
  const clock = frameClock();
  const render = (values: number[]) => <HjmNativeProvider reducedMotion={false}><LineChart {...props} animateChanges area={false} categories={values.map((_, i) => String(i))} series={data(values)} /></HjmNativeProvider>;
  act(() => { tree = create(render([5, 2, 3, 7, 1])); }); layout();
  const settled = lines();
  act(() => tree.update(render([1, 5, 2])));
  for (let i = 0; i < 3; i++) clock.step(110);
  act(() => tree.update(render([5, 2, 3, 7, 1])));
  expect(clock.frames.size).toBe(1);
  // The move starts where the line was drawn, not at the new data.
  expect(lines()).not.toEqual(settled);
  for (let i = 0; i < 3; i++) clock.step(110);
  expect(clock.frames.size).toBe(0);
  expect(lines()).toEqual(settled);
  expect(chart().props.accessibilityValue.text).toBe("4 1");
});
it("keeps a bar's move and its end when another prop of the bar changes during the move (QA round 32)", () => {
  const clock = frameClock();
  const render = (categories: string[], values: number[], focusIndex: number | null) => <HjmNativeProvider reducedMotion={false}>
    <BarChart {...props} animateChanges categories={categories} series={data(values)} focusIndex={focusIndex} onFocusChange={() => {}} />
  </HjmNativeProvider>;
  const weeks = ["9/20", "9/27", "10/4", "10/11"], halfYear = ["8/23", "8/30", "9/6", "9/13", ...weeks];
  act(() => { tree = create(render(halfYear, [1, 2, 3, 4, 5, 6, 7, 8], null)); }); layout();
  const target = bars();
  act(() => tree.update(render(weeks, [5, 6, 7, 8], 0)));
  for (let i = 0; i < 3; i++) clock.step(110);
  // Back to 26주 with the pressed bar let go in the same move, then the focus line's re-render mid-move.
  act(() => tree.update(render(halfYear, [1, 2, 3, 4, 5, 6, 7, 8], null)));
  clock.step(20);
  const middle = bars();
  expect(middle.slice(4).map(bar => bar.width)).not.toEqual(target.slice(4).map(bar => bar.width));
  act(() => tree.update(render(halfYear, [1, 2, 3, 4, 5, 6, 7, 8], 7)));
  act(() => tree.update(render(halfYear, [1, 2, 3, 4, 5, 6, 7, 8], null)));
  for (let i = 0; i < 3; i++) clock.step(110);
  expect(clock.frames.size).toBe(0);
  expect(bars()).toEqual(target);
});
it("starts new data from the frame on screen when it comes during a move", () => {
  const clock = frameClock();
  const render = (values: number[]) => <HjmNativeProvider reducedMotion={false}><BarChart {...props} animateChanges categories={["A", "B"]} series={data(values)} /></HjmNativeProvider>;
  act(() => { tree = create(render([2, 8])); }); layout();
  act(() => tree.update(render([8, 2])));
  clock.step(0); clock.step(60);
  const between = bars()[0]!.height;
  act(() => tree.update(render([4, 4])));
  // Drawn in the same commit as the data change: no jump to the end or back to the start.
  expect(bars()[0]!.height).toBeCloseTo(between, 6);
  for (let i = 0; i < 3; i++) clock.step(110);
  expect(bars()[0]!.height).toBe(bars()[1]!.height);
});
it("retains observed category on reorder and snaps under reduced motion", () => {
  const raf = vi.fn(); vi.stubGlobal("requestAnimationFrame", raf);
  const render = (categories: string[], values: number[]) => <HjmNativeProvider reducedMotion><BarChart {...props} animateChanges defaultFocusIndex={1} categories={categories} series={data(values)} /></HjmNativeProvider>;
  act(() => { tree = create(render(["A", "B"], [2, 5])); }); layout();
  act(() => tree.update(render(["B", "A"], [9, 3])));
  expect(chart().props.accessibilityValue.text).toBe("B 9");
  expect(raf).not.toHaveBeenCalled();
});
it("uses a measured clipping boundary for split emphasis", () => {
  act(() => { tree = create(<HjmNativeProvider><LineChart {...props} categories={["A", "B", "C"]} series={data([1, 5, 2])} focusIndex={1} scrubEmphasis="before" /></HjmNativeProvider>); }); layout();
  expect(tree.root.findAll(node => typeof node.type === "string" && node.props.clipPath)).toHaveLength(1);
});
