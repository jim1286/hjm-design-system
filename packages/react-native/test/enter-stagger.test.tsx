import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { motion, stagger } from "@hjmds/design-contracts/foundations";
import { contentTransitionMotion } from "@hjmds/design-contracts/content-transition";
import { EnterStagger, IconTransition, RevealText } from "../src/content-transition.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; vi.restoreAllMocks(); });

// Leave timings unfinished so the start values and the configuration stay observable.
function observeTimings() {
  const runs: { value: Animated.Value; config: { delay?: number; duration?: number; toValue: number }; stop: ReturnType<typeof vi.fn> }[] = [];
  vi.spyOn(Animated, "timing").mockImplementation((value, config) => {
    const stop = vi.fn();
    runs.push({ value: value as Animated.Value, config: config as (typeof runs)[number]["config"], stop });
    return { start: vi.fn(), stop, reset: vi.fn() };
  });
  return runs;
}
const sections = (count: number) => Array.from({ length: count }, (_, index) => <View key={`s${index}`} testID={`s${index}`} />);
const value = (animated: Animated.Value) => (animated as unknown as { current: number }).current;

it("enters each child once at mount, 40ms apart, the delay stopping at the sixth child", () => {
  const runs = observeTimings();
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><EnterStagger>{sections(8)}</EnterStagger></HjmNativeProvider>); });
  expect(runs.map((run) => run.config.delay)).toEqual([0, 40, 80, 120, 160, 200, 200, 200].map((ms) => Math.min(ms, (stagger.maxSteps - 1) * stagger.step)));
  expect(runs.every((run) => run.config.duration === motion.normal && run.config.toValue === 1)).toBe(true);
  expect(runs.every((run) => value(run.value) === 0)).toBe(true);
  const wrapper = tree!.root.findByProps({ testID: "s0" }).parent!;
  expect(wrapper.props.style.transform[0].translateY.configuration.outputRange).toEqual([stagger.distance, 0]);
  // Re-rendering or adding a child does not replay anything; the new child has no entrance.
  act(() => tree!.update(<HjmNativeProvider reducedMotion={false}><EnterStagger>{sections(9)}</EnterStagger></HjmNativeProvider>));
  expect(runs).toHaveLength(8);
  expect(tree!.root.findByProps({ testID: "s8" }).parent!.props.style).toBeUndefined();
});

it("fades every child together without travel under reduced motion, and shows them at once with motion none", () => {
  const runs = observeTimings();
  act(() => { tree = create(<HjmNativeProvider reducedMotion><EnterStagger>{sections(3)}</EnterStagger></HjmNativeProvider>); });
  expect(runs.map((run) => run.config.delay)).toEqual([0, 0, 0]);
  expect(tree!.root.findByProps({ testID: "s2" }).parent!.props.style.transform[0].translateY.configuration.outputRange).toEqual([0, 0]);
  act(() => tree!.unmount());
  runs.length = 0;
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><EnterStagger motion="none">{sections(3)}</EnterStagger></HjmNativeProvider>); });
  expect(runs).toHaveLength(0);
});

it("lands every child when unmounted mid-entrance", () => {
  const runs = observeTimings();
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><EnterStagger>{sections(2)}</EnterStagger></HjmNativeProvider>); });
  act(() => tree!.unmount());
  tree = undefined;
  expect(runs.every((run) => value(run.value) === 1)).toBe(true);
});

it("keeps the old glyph fading out over the new one for motion.fast, hidden from assistive tech", () => {
  const runs = observeTimings();
  const glyph = (name: string) => <View testID={name} />;
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><IconTransition stateKey="copy">{glyph("copy")}</IconTransition></HjmNativeProvider>); });
  expect(runs).toHaveLength(0);
  act(() => tree!.update(<HjmNativeProvider reducedMotion={false}><IconTransition stateKey="copied">{glyph("check")}</IconTransition></HjmNativeProvider>));
  expect(runs.map((run) => run.config.duration)).toEqual([motion.fast, motion.fast]);
  const old = tree!.root.findByProps({ testID: "copy" }).parent!;
  expect(old.props.pointerEvents).toBe("none");
  expect(old.props.style.transform[0].scale.configuration.outputRange).toEqual([contentTransitionMotion.icon, 1]);
  expect(tree!.root.findByProps({ testID: "check" })).toBeTruthy();
  const root = tree!.root.findAll((node) => node.type === View && node.props.accessibilityElementsHidden === true)[0]!;
  expect(root.props.importantForAccessibility).toBe("no-hide-descendants");
});

it("swaps the glyph at once under reduced motion", () => {
  const runs = observeTimings();
  const glyph = (name: string) => <View testID={name} />;
  act(() => { tree = create(<HjmNativeProvider reducedMotion><IconTransition stateKey="play">{glyph("play")}</IconTransition></HjmNativeProvider>); });
  act(() => tree!.update(<HjmNativeProvider reducedMotion><IconTransition stateKey="pause">{glyph("pause")}</IconTransition></HjmNativeProvider>));
  expect(runs).toHaveLength(0);
  expect(tree!.root.findAllByProps({ testID: "play" })).toHaveLength(0);
});

it("flickers RevealText through the candidates on a new revealKey, slowing, then lands the value and settles", () => {
  vi.useFakeTimers();
  try {
    const runs = observeTimings();
    const settled = vi.fn();
    const reveal = (key: string, reducedMotion = false) => (
      <HjmNativeProvider reducedMotion={reducedMotion}>
        <RevealText value="라면" candidates={["김밥", "라면", "짜장면"]} revealKey={key} onSettle={settled} />
      </HjmNativeProvider>
    );
    act(() => { tree = create(reveal("draw-0")); });
    const shown = () => tree!.root.findAll((node) => node.type === Text && node.props.style === undefined).map((node) => node.props.children);
    const root = () => tree!.root.find((node) => typeof node.type === "string" && node.props.accessibilityRole === "text");
    // The first key shows the value without a flicker; the name is the value throughout.
    expect(shown()).toEqual(["라면"]);
    expect(settled).not.toHaveBeenCalled();
    act(() => tree!.update(reveal("draw-1")));
    expect(shown()).toEqual(["김밥"]);
    expect(root().props.accessibilityLabel).toBe("라면");
    act(() => { vi.advanceTimersByTime(stagger.step); });
    expect(shown()).toEqual(["짜장면"]);
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(shown()).toEqual(["라면"]);
    expect(settled).toHaveBeenCalledOnce();
    expect(runs.at(-1)!.config).toMatchObject({ toValue: 1, duration: motion.fast });
    // Every text is reserved at zero height so the widest decides the width.
    expect(tree!.root.findAll((node) => node.type === Text && node.props.style?.height === 0).map((node) => node.props.children)).toEqual(["라면", "김밥", "짜장면"]);
    // Reduced motion lands at once.
    act(() => tree!.update(reveal("draw-2", true)));
    expect(shown()).toEqual(["라면"]);
    expect(settled).toHaveBeenCalledTimes(2);
  } finally { vi.useRealTimers(); }
});
