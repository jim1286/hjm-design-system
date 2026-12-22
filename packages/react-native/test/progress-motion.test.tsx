import type { ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Animated } from "react-native";
import { motion } from "@hjmds/design-contracts/foundations";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Progress } from "../src/feedback.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ScrollProgress } from "../src/scroll-progress.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Driver = { current: number; setValue(value: number): void };
type Timing = { driver: Driver; toValue: number; duration: number; stopped: boolean; finish(): void };
const timings: Timing[] = [];
let tree: ReactTestRenderer | undefined;

beforeEach(() => {
  timings.length = 0;
  // The shared mock settles a timing at once; these cases need the moment while it is still moving.
  vi.spyOn(Animated, "timing").mockImplementation(((driver: Driver, configuration: { toValue: number; duration: number }) => {
    let done: ((result: { finished: boolean }) => void) | undefined;
    const timing: Timing = { driver, toValue: configuration.toValue, duration: configuration.duration, stopped: false,
      finish: () => { driver.setValue(configuration.toValue); done?.({ finished: true }); } };
    return {
      start: (callback?: typeof done) => { done = callback; timings.push(timing); },
      stop: () => { timing.stopped = true; done?.({ finished: false }); done = undefined; },
    };
  }) as never);
});
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });

const show = (node: ReactNode, reducedMotion = false) => act(() => {
  const app = <HjmNativeProvider reducedMotion={reducedMotion}>{node}</HjmNativeProvider>;
  if (tree) tree.update(app); else tree = create(app);
});
const host = (name: string) => (node: ReactTestInstance) => node.type === name;
const bars = () => tree!.root.findAll(host("AnimatedView")).map((node) => (node.props.style as { width: { __animatedValue: Driver; configuration: unknown } }).width);
const dashOffset = () => tree!.root.findAll(host("Circle"))[1]!.props.strokeDashoffset as number;

it("draws the first bar value at once and moves to the next from where it is", () => {
  show(<Progress label="Water" value={20} />);
  expect(bars()[0]!.__animatedValue.current).toBe(0.2);
  expect(timings).toHaveLength(0);
  show(<Progress label="Water" value={60} />);
  expect(timings).toMatchObject([{ toValue: 0.6, duration: motion.normal, stopped: false }]);
  timings[0]!.driver.setValue(0.4);
  show(<Progress label="Water" value={80} />);
  expect(timings[0]!.stopped).toBe(true);
  expect(timings[1]).toMatchObject({ toValue: 0.8 });
  expect(bars()[0]!.__animatedValue.current).toBe(0.4);
});

it("moves the ring without drawing its end first, then keeps the settled share", () => {
  const ring = (value: number) => <Progress shape="circular" label="Goal" value={value} />;
  show(ring(25));
  const start = dashOffset();
  show(ring(75));
  expect(dashOffset()).toBe(start);
  act(() => timings[0]!.finish());
  expect(dashOffset()).toBeCloseTo(start / 3);
});

it("runs one edge through the segments", () => {
  show(<Progress label="Days" value={1} max={4} segments={4} />);
  show(<Progress label="Days" value={3} max={4} segments={4} />);
  expect(timings).toHaveLength(1);
  expect(new Set(bars().map((width) => width.__animatedValue)).size).toBe(1);
  expect(bars()[1]!.configuration).toMatchObject({ inputRange: [0.25, 0.5], outputRange: ["0%", "100%"], extrapolate: "clamp" });
});

it("starts no movement from an unknown value, under reduced motion, or behind a scroll", () => {
  show(<Progress label="Upload" />);
  show(<Progress label="Upload" value={40} />);
  expect(bars()[0]!.__animatedValue.current).toBe(0.4);
  show(<Progress label="Upload" value={90} />, true);
  expect(bars()[0]!.__animatedValue.current).toBe(0.9);
  const reading = (offset: number) => <ScrollProgress label="Reading" metrics={{ offset, contentSize: 300, viewportSize: 100 }} />;
  show(reading(0));
  show(reading(100));
  expect(bars()[0]!.__animatedValue.current).toBe(0.5);
  expect(timings).toHaveLength(0);
});
