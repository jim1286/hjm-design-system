import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Platform, Text, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { ScratchReveal, type ScratchRevealProps } from "../src/scratch-reveal.js";
import { HjmNativeProvider } from "../src/provider.js";

// As cell-trace.test.tsx: a test plays the touch through what the builder recorded. The native recognizer is not proven here.
type TouchEvent = Readonly<{ x: number; y: number; state?: number; numberOfPointers?: number }>;
const pan = vi.hoisted(() => ({ config: {} as Record<string, unknown>, on: {} as Record<string, (at: TouchEvent, success?: boolean) => void> }));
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

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; Platform.OS = "android"; });

const onReveal = vi.fn();
const element = (props: Partial<ScratchRevealProps>) => (
  <HjmNativeProvider reducedMotion theme="light"><ScratchReveal label="긁어 보세요" revealed={false} onReveal={onReveal} {...props}><Text>당첨</Text></ScratchReveal></HjmNativeProvider>
);
function show(props: Partial<ScratchRevealProps> = {}) {
  onReveal.mockClear();
  act(() => { tree = create(element(props)); });
  const root = tree!.root.findAll((node) => node.type === View && node.props.onLayout)[0]!;
  act(() => root.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 100 } } }));
}
const update = (props: Partial<ScratchRevealProps>) => act(() => tree!.update(element(props)));
const down = (x: number, y: number) => act(() => pan.on.onBegin!({ x, y }));
const move = (x: number, y: number) => act(() => pan.on.onUpdate!({ x, y }));
const lift = (x: number, y: number) => act(() => { pan.on.onEnd!({ x, y }, true); pan.on.onFinalize!({ x, y, state: 5, numberOfPointers: 0 }); });
const covers = () => tree!.root.findAll((node) => typeof node.type === "string" && node.props.accessibilityLabel === "긁어 보세요");
const marks = () => tree!.root.findAll((node) => typeof node.type === "string" && node.type === "Path").map((node) => node.props.d as string);
const content = () => tree!.root.findAll((node) => typeof node.type === "string" && node.props.importantForAccessibility !== undefined)[0]!;

it("asks once when half of the cover is scratched and keeps the scratches apart", () => {
  show();
  down(0, 20); move(200, 20); lift(200, 20);
  expect(marks()).toEqual(["M0,20L200,20"]);
  expect(onReveal).not.toHaveBeenCalled();
  down(200, 60); move(0, 60);
  expect(onReveal).toHaveBeenCalledTimes(1);
  move(0, 95); move(200, 95); lift(200, 95);
  expect(onReveal).toHaveBeenCalledTimes(1);
});

it("hides what is covered, and takes the cover away and puts a whole one back", () => {
  show();
  expect(content().props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });
  down(0, 20); move(200, 20); lift(200, 20);
  update({ revealed: true });
  expect(covers()).toHaveLength(0);
  expect(content().props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false, importantForAccessibility: "auto" });
  update({ revealed: false });
  expect(covers()).toHaveLength(1);
  expect(marks()).toEqual([]);
});

it.each(["ios", "android"] as const)("opens without scratching for a screen reader (%s)", (os) => {
  Platform.OS = os;
  show();
  const activate = (node = covers()[0]!) => act(() => (os === "ios" ? node.props.onAccessibilityTap() : node.props.onAccessibilityAction({ nativeEvent: { actionName: "activate" } })));
  activate();
  expect(onReveal).toHaveBeenCalledTimes(1);
  update({ disabled: true });
  expect(pan.config.enabled).toBe(false);
  activate();
  expect(onReveal).toHaveBeenCalledTimes(1);
});
