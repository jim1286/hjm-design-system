import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { Animated } from "react-native";
import { IconButton } from "../src/actions.js";
import { DrawingPad, DrawingView } from "../src/drawing-pad.js";
import { LucideGlyph } from "../src/internal/lucide-glyph.js";
import { OwnedTouch } from "../src/internal/owned-touch.js";
import { HjmNativeProvider } from "../src/provider.js";
import { SpinWheel } from "../src/spin-wheel.js";
import { SwipeArea } from "../src/swipe-area.js";

// Gesture Handler needs the native runtime: the builder records what the area asked for, so a test plays a touch through
// it. This proves what a touch does, not that the native recognizer beats a scroll view.
const pan = vi.hoisted(() => ({ config: {} as Record<string, unknown>, on: {} as Record<string, (event: { x: number; y: number; state?: number; numberOfPointers?: number }, success?: boolean) => void> }));
vi.mock("react-native-gesture-handler", () => {
  const Pan = () => {
    const gesture: Record<string, (value: never) => unknown> = {};
    for (const name of ["runOnJS", "enabled", "minDistance", "maxPointers"]) gesture[name] = (value) => { pan.config[name] = value; return gesture; };
    for (const name of ["onBegin", "onUpdate", "onEnd", "onFinalize"]) gesture[name] = (handler) => { pan.on[name] = handler; return gesture; };
    return gesture;
  };
  const Children = ({ children }: { children: React.ReactNode }) => children;
  return { Gesture: { Pan }, GestureDetector: Children, GestureHandlerRootView: Children, State: { FAILED: 1, CANCELLED: 3, END: 5 } };
});
const down = (x: number, y: number) => pan.on.onBegin!({ x, y }), move = (x: number, y: number) => pan.on.onUpdate!({ x, y });
const lift = (x: number, y: number) => { pan.on.onEnd!({ x, y }, true); pan.on.onFinalize!({ x, y, state: 5, numberOfPointers: 0 }, true); };
// A pan that had begun to move and was taken away, at the average of both fingers.
const cancel = (x: number, y: number) => { pan.on.onEnd!({ x, y }, false); pan.on.onFinalize!({ x, y, state: 3, numberOfPointers: 2 }, false); };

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

it("OwnedTouch tells a lifted finger from a touch taken away and never moves to where the latter ended", () => {
  const moved = vi.fn(), ended = vi.fn();
  show(<OwnedTouch disabled={false} onDown={() => {}} onMove={moved} onEnd={ended}>{null}</OwnedTouch>);
  const tap = (state: number, numberOfPointers: number) => { down(5, 5); pan.on.onFinalize!({ x: 5, y: 5, state, numberOfPointers }, false); };
  down(5, 5); lift(40, 5);
  expect(moved.mock.calls).toEqual([[{ x: 40, y: 5 }]]);
  down(5, 5); cancel(200, 200);
  expect(moved).toHaveBeenCalledTimes(1);
  // Still never moved: lifted, a second finger, a call.
  tap(1, 1); tap(1, 2); tap(3, 1);
  expect(ended.mock.calls.map(([end]) => end.lifted)).toEqual([true, false, true, false, false]);
});

const drawingInks = { inks: [{ ink: "black", label: "검정" }] as const, labels: { inks: "색", eraser: "지우개", undo: "되돌리기" } };
const hosts = (root: ReactTestInstance, type: string) => root.findAll((node) => (node.type as unknown) === type);

it("DrawingPad marks a wide drawing, keeps what was drawn when the touch is taken away and drops it when the shape changed", () => {
  const changed = vi.fn();
  const pad = (value: string) => <DrawingPad label="이름" shape="wide" value={value} onValueChange={changed} {...drawingInks} />;
  const paper = show(pad("")).findAll((node: ReactTestInstance) => node.props.accessibilityLabel === "이름" && typeof node.type === "string")[0]!;
  act(() => { paper.props.onLayout({ nativeEvent: { layout: { width: 258, height: 130 } } }); down(1, 1); });
  act(() => move(129, 65));
  act(() => cancel(250, 1));
  expect(changed.mock.calls).toEqual([["#2.k0000g080"]]);
  act(() => down(1, 1));
  show(pad("k0101"));
  act(() => lift(100, 100));
  expect(changed).toHaveBeenCalledTimes(1);
});

it("DrawingPad's tools take the button's ink, not black", () => {
  const root = show(<DrawingPad label="그림" value="" onValueChange={() => {}} {...drawingInks} />);
  for (const label of ["지우개", "되돌리기"]) {
    const button = root.find((node) => node.type === IconButton && node.props.label === label);
    const { color } = button.findByType(LucideGlyph).props;
    expect(color).toMatch(/^(#|rgb)/);
    expect(color).not.toMatch(/^#000(000)?$/);
  }
});

it("a guide lies over the ink, is read out and stays out of the value; DrawingView shows it only when given", () => {
  const changed = vi.fn(), guide = { kind: "letters", text: "가 " } as const;
  const root = show(<DrawingPad label="따라 쓰기" value="x0101" guide={guide} onValueChange={changed} {...drawingInks} />);
  const paper = root.findAll((node) => node.props.accessibilityLabel === "따라 쓰기" && typeof node.type === "string")[0]!;
  expect(paper.props.accessibilityValue).toEqual({ text: "가 " });
  const layers = hosts(paper, "Svg");
  expect(layers).toHaveLength(2);
  expect(hosts(layers[0]!, "SvgText")).toHaveLength(0);
  expect(hosts(layers[1]!, "SvgText").map((letter) => letter.props.children)).toEqual(["가"]);
  act(() => { paper.props.onLayout({ nativeEvent: { layout: { width: 258, height: 258 } } }); down(129, 129); });
  act(() => lift(129, 129));
  expect(changed.mock.calls).toEqual([["x0101.kg0g0g0g0"]]);
  expect(hosts(show(<DrawingView label="그림" value="#3.k0101" />), "Svg").map((layer) => layer.props.viewBox)).toEqual(["0 0 1024 341"]);
  expect(hosts(show(<DrawingView label="그림" value="#3.k0101" guide={guide} />), "Svg")).toHaveLength(2);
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
