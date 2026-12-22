import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { Animated } from "react-native";
import { DrawingPad } from "../src/drawing-pad.js";
import { HjmNativeProvider } from "../src/provider.js";
import { SpinWheel } from "../src/spin-wheel.js";
import { SwipeArea } from "../src/swipe-area.js";

// Gesture Handler needs the native runtime: the builder records what the area asked for, so a test plays a touch through
// it. This proves what a touch does, not that the native recognizer beats a scroll view.
const pan = vi.hoisted(() => ({ config: {} as Record<string, unknown>, on: {} as Record<string, (at?: { x: number; y: number }) => void> }));
vi.mock("react-native-gesture-handler", () => {
  const Pan = () => {
    const gesture: Record<string, (value: never) => unknown> = {};
    for (const name of ["runOnJS", "enabled", "minDistance", "maxPointers"]) gesture[name] = (value) => { pan.config[name] = value; return gesture; };
    for (const name of ["onBegin", "onUpdate", "onEnd", "onFinalize"]) gesture[name] = (handler) => { pan.on[name] = handler; return gesture; };
    return gesture;
  };
  const Children = ({ children }: { children: React.ReactNode }) => children;
  return { Gesture: { Pan }, GestureDetector: Children, GestureHandlerRootView: Children };
});
const down = (x: number, y: number) => pan.on.onBegin!({ x, y }), move = (x: number, y: number) => pan.on.onUpdate!({ x, y });
const lift = (x: number, y: number) => { pan.on.onEnd!({ x, y }); pan.on.onFinalize!(); };

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const show = (element: ReactElement, reducedMotion = false) => {
  const wrapped = <HjmNativeProvider reducedMotion={reducedMotion}>{element}</HjmNativeProvider>;
  act(() => { if (tree) tree.update(wrapped); else tree = create(wrapped); });
  return tree!.root;
};
it("SpinWheel rests on the first key and settles once for a new one", () => {
  const settled = vi.fn();
  const wheel = (resultId: string | null, spinKey: string) => <SpinWheel label="벌칙 돌림판" items={[{ id: "a", label: "노래" }, { id: "b", label: "춤" }]} resultId={resultId} spinKey={spinKey} onSettle={settled} />;
  show(wheel(null, "none"), true);
  expect(settled).not.toHaveBeenCalled();
  show(wheel("b", "one"), true);
  expect(settled).toHaveBeenCalledTimes(1);
  show(wheel("b", "one"), true);
  expect(settled).toHaveBeenCalledTimes(1);
});

it("SpinWheel lands on the result's slice even when an item was added during the spin", () => {
  let finish: (() => void) | undefined, rotation: { setValue: (value: number) => void } | undefined;
  const timing = vi.spyOn(Animated, "timing").mockImplementation(((value: typeof rotation) => {
    rotation = value;
    return { start: (done?: (result: { finished: boolean }) => void) => { finish = () => done?.({ finished: true }); }, stop: () => {} };
  }) as never);
  try {
    const items = [{ id: "a", label: "노래" }, { id: "b", label: "춤" }];
    const wheel = (list: typeof items, spinKey: string) => <SpinWheel label="벌칙 돌림판" items={list} resultId="b" spinKey={spinKey} />;
    show(wheel(items, "one"));
    show(wheel(items, "two"));
    const landed = vi.spyOn(rotation!, "setValue");
    show(wheel([...items, { id: "c", label: "벌칙" }], "two"));
    act(() => finish!());
    // b is now the middle third (120–240° from the top): a wheel turned by r has 360 - r under the pointer.
    const under = 360 - landed.mock.lastCall![0];
    expect(under).toBeGreaterThan(120);
    expect(under).toBeLessThan(240);
  } finally { timing.mockRestore(); }
});

it("SwipeArea reports one direction a touch, a flick's too, and owns the touch from its first move", () => {
  const swiped = vi.fn();
  show(<SwipeArea onSwipe={swiped} directionLabels={{ up: "위로", down: "아래로", left: "왼쪽으로", right: "오른쪽으로" }}>{null}</SwipeArea>);
  expect(pan.config).toMatchObject({ enabled: true, minDistance: 0, maxPointers: 1, runOnJS: true });
  down(100, 100); move(110, 100);
  expect(swiped).not.toHaveBeenCalled();
  move(102, 160); move(102, 260); lift(300, 260);
  expect(swiped.mock.calls).toEqual([["down"]]);
  down(100, 100); lift(20, 100);
  expect(swiped).toHaveBeenLastCalledWith("left");
});

it("DrawingPad gives the drawing once the finger lifts, undoes it and refuses a stroke past the limit", () => {
  const changed = vi.fn(), full = vi.fn();
  const pad = (value: string, maxLength?: number) => <DrawingPad label="그림판" value={value} onValueChange={changed} onFull={full} {...(maxLength ? { maxLength } : {})}
    inks={[{ ink: "black", label: "검정" }, { ink: "blue", label: "파랑" }]} labels={{ inks: "색", eraser: "지우개", undo: "되돌리기" }} />;
  const paper = show(pad("")).findAll((node: ReactTestInstance) => node.props.accessibilityLabel === "그림판" && typeof node.type === "string")[0]!;
  act(() => { paper.props.onLayout({ nativeEvent: { layout: { width: 256, height: 256 } } }); down(0, 0); });
  act(() => move(128, 128));
  expect(changed).not.toHaveBeenCalled();
  act(() => lift(128, 128));
  expect(changed.mock.calls).toEqual([["k0000g0g0"]]);
  const root = show(pad("k0000g0g0"));
  act(() => root.findAll((node) => node.props.accessibilityLabel === "되돌리기" && node.props.onPress)[0]!.props.onPress());
  expect(changed).toHaveBeenLastCalledWith("");
  show(pad("k0000g0g0", 12));
  act(() => down(5, 5));
  act(() => lift(5, 5));
  expect(full).toHaveBeenCalledTimes(1);
  expect(changed).toHaveBeenCalledTimes(2);
});
