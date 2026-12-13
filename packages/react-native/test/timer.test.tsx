import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AccessibilityInfo } from "react-native";
import { timerRecipe, type TimerSnapshot } from "@hjmds/design-contracts/components/timer";
import { TimerDisplay, type TimerDisplayProps } from "../src/timer.js";
import { HjmNativeProvider } from "../src/provider.js";
import { startedAnimatedTimings } from "./react-native.mock.js";

// TimerDisplay reads the wall clock against the stored snapshot; fake Date/setTimeout/animation frames stand in for it.
const T0 = 1_800_000_000_000;
let tree: ReactTestRenderer | undefined;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: T0 });
  // Node has no animation frames: a 16ms fake-timer frame stands in, so the frame loop is counted by getTimerCount too.
  vi.stubGlobal("requestAnimationFrame", (callback: (time: number) => void) => setTimeout(() => callback(Date.now()), 16));
  vi.stubGlobal("cancelAnimationFrame", (id: ReturnType<typeof setTimeout>) => clearTimeout(id));
  startedAnimatedTimings.length = 0;
});
afterEach(() => {
  act(() => tree?.unmount());
  tree = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const running = (startedAt = T0): TimerSnapshot => ({ status: "running", elapsedMs: 0, startedAt });
const base: TimerDisplayProps = {
  label: "Egg timer",
  snapshot: running(),
  durationMs: 65_000,
  formatAccessibleValue: (ms) => `${Math.ceil(ms / 1000)} s`,
  statusLabels: { running: "Running", paused: "Paused", finished: "Finished" },
};
const arcs: { setNativeProps: ReturnType<typeof vi.fn> }[] = [];
// `durationMs: undefined` turns the countdown base into a stopwatch; the key is dropped, as a product would omit it.
type Overrides = { [Key in keyof TimerDisplayProps]?: TimerDisplayProps[Key] | undefined };
function element(overrides: Overrides, reducedMotion = false) {
  const props = Object.fromEntries(Object.entries({ ...base, ...overrides }).filter(([, value]) => value !== undefined)) as TimerDisplayProps;
  return <HjmNativeProvider reducedMotion={reducedMotion} theme="light"><TimerDisplay {...props} /></HjmNativeProvider>;
}
function render(props: Overrides = {}, reducedMotion = false, width = 320) {
  arcs.length = 0;
  act(() => {
    tree = create(element(props, reducedMotion), {
      createNodeMock: () => { const node = { setNativeProps: vi.fn() }; arcs.push(node); return node; },
    });
  });
  // The ring's square reports the size Yoga gave it: the recipe diameter, or a genuinely narrower slot's width.
  const square = ringSquare();
  if (square) act(() => square.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: Math.min(width, square.props.style.width), height: 0 } } }));
  return tree!;
}
const rerender = (props: Overrides, reducedMotion = false) => act(() => tree!.update(element(props, reducedMotion)));
const ringSquare = () => tree!.root.findAll((node) => typeof node.type === "string" && node.props.style?.aspectRatio === 1)[0];
const timer = () => tree!.root.find((node) => typeof node.type === "string" && node.props.accessibilityRole === "timer");
const host = (name: string) => (node: ReactTestInstance) => node.type === name;
const shown = () => JSON.stringify(tree!.toJSON());
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

it("is one timer element with its label and the formatted remaining time as its value", () => {
  render();
  expect(timer().props).toMatchObject({ accessible: true, accessibilityLabel: "Egg timer", accessibilityValue: { text: "65 s" } });
  expect(shown()).toContain("\"1:05\"");
});

it("ticks on each second boundary, rounding a countdown up", () => {
  render();
  advance(999);
  expect(shown()).toContain("\"1:05\"");
  advance(1);
  expect(shown()).toContain("\"1:04\"");
  expect(timer().props.accessibilityValue.text).toBe("64 s");
  advance(4_000);
  expect(shown()).toContain("\"1:00\"");
});

it("calls onFinish once when the countdown reaches zero and stops ticking", () => {
  const onFinish = vi.fn();
  render({ durationMs: 2_000, onFinish });
  advance(2_000);
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(shown()).toContain("\"0:00\"");
  expect(vi.getTimerCount()).toBe(0);
  rerender({ durationMs: 2_000, onFinish });
  expect(onFinish).toHaveBeenCalledTimes(1);
});

it("finishes at mount when the stored run already ended (the app returned late)", () => {
  const onFinish = vi.fn();
  render({ snapshot: running(T0 - 90_000), onFinish });
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(shown()).toContain("\"0:00\"");
});

it("keeps no timers while inactive or after unmount", () => {
  render({ active: false });
  expect(vi.getTimerCount()).toBe(0);
  rerender({ active: true });
  expect(vi.getTimerCount()).toBe(1);
  act(() => tree!.unmount());
  tree = undefined;
  expect(vi.getTimerCount()).toBe(0);
});

it("draws a stopwatch's hundredths on animation frames only while running", () => {
  render({ durationMs: undefined, precision: "centiseconds" });
  advance(1_250);
  expect(shown()).toMatch(/"0:01".*"\.2\d"/);
  rerender({ durationMs: undefined, precision: "centiseconds", active: false });
  expect(vi.getTimerCount()).toBe(0);
});

it("rejects a ring for a stopwatch: there is no end to fill", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => render({ durationMs: undefined, presentation: "ring" })).toThrow(TypeError);
});

it("sizes the ring from the recipe, not from its parent, and shrinks it only in a narrower slot", () => {
  render();
  // The timer and its square carry their own size, so a content-sized parent cannot feed its width back (2026-12-13).
  expect(timer().props.onLayout).toBeUndefined();
  expect(ringSquare()!.props.style).toMatchObject({ width: timerRecipe.ring.sizes.large, flexShrink: 1, aspectRatio: 1 });
  expect(tree!.root.findAll((node) => typeof node.type === "string" && node.props.style?.maxWidth === "100%")[0]!.props.style)
    .toEqual({ flexDirection: "row", maxWidth: "100%" });
  expect(tree!.root.findAll(host("Svg"))[0]!.props.width).toBe(timerRecipe.ring.sizes.large);
  render({ size: "medium" });
  expect(ringSquare()!.props.style.width).toBe(timerRecipe.ring.sizes.medium);
  render({}, false, 120);
  expect(tree!.root.findAll(host("Svg"))[0]!.props.width).toBe(120);
  expect(tree!.root.findAll(host("Circle"))[1]!.props.strokeLinecap).toBe("round");
});

it("runs the arc as one linear timing, but steps it each second under reduced motion", () => {
  render();
  expect(startedAnimatedTimings.at(-1)?.duration).toBe(65_000);
  startedAnimatedTimings.length = 0;
  render({}, true);
  expect(startedAnimatedTimings).toHaveLength(0);
  advance(1_000);
  const { sizes, strokeWidth } = timerRecipe.ring;
  const circumference = 2 * Math.PI * ((sizes.large - strokeWidth.large) / 2);
  const steps = arcs.flatMap((node) => node.setNativeProps.mock.calls.map(([props]) => props as { strokeDashoffset: number }));
  expect(steps.at(-1)?.strokeDashoffset).toBeCloseTo(circumference * (1 - 64 / 65));
});

it("speaks a status change and each requested remaining mark once", () => {
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  render({ announceRemainingAt: [60_000] });
  advance(5_000);
  expect(announce).toHaveBeenCalledWith("60 s", { queue: true });
  advance(5_000);
  expect(announce).toHaveBeenCalledTimes(1);
  rerender({ announceRemainingAt: [60_000], snapshot: { status: "paused", elapsedMs: 10_000, startedAt: null } });
  expect(announce).toHaveBeenLastCalledWith("Paused", { queue: true });
});

it("stays silent on status changes with announceStatus={false} but still speaks remaining marks", () => {
  // 2026-12-13 Utilverse QA: a stopwatch's lap rows each queued "Paused" again after the main reading.
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  render({ announceStatus: false, statusLabels: undefined, announceRemainingAt: [60_000] });
  advance(5_000);
  expect(announce).toHaveBeenCalledExactlyOnceWith("60 s", { queue: true });
  rerender({ announceStatus: false, statusLabels: undefined, snapshot: { status: "paused", elapsedMs: 10_000, startedAt: null } });
  rerender({ announceStatus: false, statusLabels: undefined, snapshot: running(T0 + 10_000) });
  expect(announce).toHaveBeenCalledTimes(1);
  // A display that speaks its status still has to say what to speak.
  expect(() => render({ statusLabels: undefined })).toThrow(/statusLabels/);
});

it("shows the phase name and one dot per phase", () => {
  render({ phase: { label: "Work", index: 1, count: 3, tone: "success" } });
  expect(shown()).toContain("\"Work\"");
  const dots = tree!.root.findAll((node) => typeof node.type === "string" && node.props.style?.width === timerRecipe.phase.dot.diameter);
  expect(dots).toHaveLength(3);
});
