import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet, View } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { touchPickerRecipe } from "@hjmds/design-contracts/components/touch-picker";
import { TouchPicker, type TouchPickerProps } from "../src/touch-picker.js";
import { HjmNativeProvider } from "../src/provider.js";

// A test plays the fingers through what the builder recorded. The native recognizers are not proven here.
type Touch = Readonly<{ id: number; x: number; y: number }>;
type Handler = (event: Readonly<{ allTouches: readonly Touch[]; changedTouches: readonly Touch[] }>, manager: Readonly<{ activate: () => void; end: () => void }>) => void;
const manual = vi.hoisted(() => ({ enabled: true, on: {} as Record<string, Handler> }));
vi.mock("react-native-gesture-handler", () => {
  const Manual = () => {
    const gesture: Record<string, (value: never) => unknown> = {};
    gesture.runOnJS = () => gesture;
    gesture.enabled = (value) => { manual.enabled = value; return gesture; };
    for (const name of ["onTouchesDown", "onTouchesMove", "onTouchesUp", "onTouchesCancelled", "onFinalize"]) gesture[name] = (handler) => { manual.on[name] = handler; return gesture; };
    return gesture;
  };
  const Children = ({ children }: { children: React.ReactNode }) => children;
  return { Gesture: { Manual }, GestureDetector: Children, GestureHandlerRootView: Children };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); });

const manager = { activate: vi.fn(), end: vi.fn() };
const onPick = vi.fn(), onFingersChange = vi.fn();
const touching = new Map<number, Touch>();
const element = (props: Partial<TouchPickerProps>) => (
  <HjmNativeProvider reducedMotion theme="light"><TouchPicker label="손가락 판" onPick={onPick} onFingersChange={onFingersChange} random={() => 0} {...props} /></HjmNativeProvider>
);
function show(props: Partial<TouchPickerProps> = {}) {
  touching.clear();
  for (const spy of [manager.activate, manager.end, onPick, onFingersChange]) spy.mockClear();
  act(() => { tree = create(element(props)); });
  const pad = tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "손가락 판")[0]!;
  act(() => pad.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 340, height: 400 } } }));
}
const down = (id: number, x = 60 * id + 60, y = 200) => act(() => { const touch = { id, x, y }; touching.set(id, touch); manual.on.onTouchesDown!({ allTouches: [...touching.values()], changedTouches: [touch] }, manager); });
// The lifted finger is still among `allTouches`, as gesture-handler 3.3.0 reports it.
const end = (name: string, id: number) => act(() => { const touch = touching.get(id)!; manual.on[name]!({ allTouches: [...touching.values()], changedTouches: [touch] }, manager); touching.delete(id); });
const up = (id: number) => end("onTouchesUp", id);
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const rings = () => tree!.root.findAll((node) => typeof node.type === "string" && node.props.testID === "hjm-touch-picker-ring").map((node) => (StyleSheet.flatten(node.props.style) as { borderWidth: number }).borderWidth);
const { waiting, chosen, rest } = touchPickerRecipe.rings;

it("starts with the first finger, waits for two and picks once nobody joined for a while", () => {
  show();
  down(0);
  expect(manager.activate).toHaveBeenCalledTimes(1);
  wait(5000);
  expect(onPick).not.toHaveBeenCalled();
  down(1); wait(1400); down(2); wait(1400);
  expect(onPick).not.toHaveBeenCalled();
  expect(rings()).toEqual([waiting.width, waiting.width, waiting.width]);
  wait(100);
  expect(onPick.mock.calls).toEqual([[{ mode: "one", picked: [1] }]]);
  expect(rings()).toEqual([chosen.width, rest.width, rest.width]);
  expect(manager.activate).toHaveBeenCalledTimes(1);
});

it.each(["onTouchesUp", "onTouchesCancelled"])("starts the wait again and frees the number when a finger leaves (%s)", (leave) => {
  show();
  down(0); down(1); down(2); wait(1400); end(leave, 0); wait(1400);
  expect(onPick).not.toHaveBeenCalled();
  down(3);
  expect(onFingersChange.mock.calls.map(([numbers]) => numbers)).toEqual([[1], [1, 2], [1, 2, 3], [2, 3], [1, 2, 3]]);
});

it("keeps the result until every finger of the round is up, then takes those already waiting", () => {
  show();
  down(0); down(1); wait(1500);
  down(2);
  expect(rings()).toHaveLength(2);
  up(0); wait(5000);
  expect(rings()).toEqual([chosen.width, rest.width]);
  up(1);
  expect(rings()).toEqual([waiting.width]);
  expect(onFingersChange).toHaveBeenLastCalledWith([1]);
  expect(manager.end).not.toHaveBeenCalled();
  up(2);
  expect(manager.end).toHaveBeenCalledTimes(1);
  expect(onPick).toHaveBeenCalledTimes(1);
});

it("splits into teams once every team can have a finger", () => {
  show({ mode: "teams", teams: 3 });
  down(0); down(1); wait(5000);
  expect(onPick).not.toHaveBeenCalled();
  down(2); wait(1500);
  const result = onPick.mock.calls[0]![0] as { mode: string; teams: number[][] };
  expect(result.mode).toBe("teams");
  expect(result.teams.map((team) => team.length)).toEqual([1, 1, 1]);
  expect(rings()).toEqual([chosen.width, chosen.width, chosen.width]);
});

it("ignores a finger beside the pad and lets go of all when disabled", () => {
  show();
  down(0); down(1, 900, 200);
  expect(rings()).toHaveLength(1);
  act(() => tree!.update(element({ disabled: true })));
  expect(manual.enabled).toBe(false);
  expect(rings()).toHaveLength(0);
});
