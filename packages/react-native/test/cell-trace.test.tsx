import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Platform, StyleSheet, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { memo } from "react";
import { cellGridRecipe } from "@hjmds/design-contracts/components/cell-grid";
import { CellTrace, type CellGridCell, type CellTraceProps } from "../src/cell-trace.js";
import { HjmNativeProvider } from "../src/provider.js";

// Gesture Handler needs the native runtime: the builder records what the board asked for, so a test plays a touch through
// it. This proves what a touch does, not that the native recognizer beats a scroll view.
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
afterEach(() => { act(() => tree?.unmount()); tree = undefined; Platform.OS = "android"; vi.restoreAllMocks(); });

const cells: CellGridCell[] = Array.from({ length: 16 }, (_, index) => ({ id: `c${index}`, accessibilityLabel: `cell ${index}`, text: String(index) }));
const onTrace = vi.fn(), onTraceEnd = vi.fn();
const element = (props: Partial<CellTraceProps>) => (
  <HjmNativeProvider reducedMotion theme="light"><CellTrace label="판" columns={4} cells={cells} onTrace={onTrace} onTraceEnd={onTraceEnd} doneLabel="다 골랐어요" {...props} /></HjmNativeProvider>
);
/** 172pt: 38pt cells, 4pt gap and frame padding, so the centre of column c is 23 + 42c. */
function show(props: Partial<CellTraceProps> = {}, width = 172) {
  onTrace.mockClear(); onTraceEnd.mockClear();
  act(() => { tree = create(element(props)); });
  const slot = tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "판")[0]!;
  act(() => slot.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height: 0 } } }));
  return tree!.root;
}
const update = (props: Partial<CellTraceProps>) => act(() => tree!.update(element(props)));
const at = (index: number) => ({ x: 23 + 42 * (index % 4), y: 23 + 42 * Math.floor(index / 4) });
const down = (index: number) => act(() => pan.on.onBegin!(at(index)));
const move = (index: number) => act(() => pan.on.onUpdate!(at(index)));
const lift = (index: number) => act(() => { pan.on.onEnd!(at(index), true); pan.on.onFinalize!({ ...at(index), state: 5, numberOfPointers: 0 }); });
const tap = (index: number) => { down(index); act(() => pan.on.onFinalize!({ ...at(index), state: 1, numberOfPointers: 1 })); };
const paths = (spy: typeof onTrace) => spy.mock.calls.map(([path]) => path);
const flat = (node: ReactTestInstance) => (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;
const cellNodes = (root: ReactTestInstance, index: number) => root.findAll((node) => typeof node.type === "string" && node.props.accessibilityLabel === `cell ${index}`);
const doneButtons = (root: ReactTestInstance) => root.findAll((node) => typeof node.type === "string" && node.props.accessibilityRole === "button"
  && node.findAll((child) => child.props.children === "다 골랐어요").length > 0);

it("reports the whole path while the finger moves and once when it lifts", () => {
  show();
  expect(pan.config).toMatchObject({ enabled: true, minDistance: 0, maxPointers: 1 });
  down(0); move(3); move(3); move(7); lift(7);
  expect(paths(onTrace)).toEqual([[0], [0, 1, 2, 3], [0, 1, 2, 3, 7]]);
  expect(paths(onTraceEnd)).toEqual([[0, 1, 2, 3, 7]]);
  // Moves that arrive after the end belong to no trace.
  move(8);
  expect(onTrace).toHaveBeenCalledTimes(3);
});

it("gives one cell for a tap and nothing for a cell that takes no touch", () => {
  show({ cells: cells.map((cell, index) => index === 1 ? { ...cell, readOnly: true } : index === 2 ? { ...cell, disabled: true } : cell) });
  tap(5);
  expect([paths(onTrace), paths(onTraceEnd)]).toEqual([[[5]], [[5]]]);
  tap(1);
  expect(onTraceEnd).toHaveBeenCalledTimes(1);
  down(0); lift(3);
  expect(paths(onTraceEnd)[1]).toEqual([0, 3]);
});

it("keeps the path of a touch that was taken away, without its last point", () => {
  show();
  down(0); move(1);
  act(() => { pan.on.onEnd!(at(3), false); pan.on.onFinalize!({ ...at(3), state: 3, numberOfPointers: 2 }); });
  expect(paths(onTraceEnd)).toEqual([[0, 1]]);
});

it("goes on through new cells and callbacks, and ends when the board is disabled or changes shape", () => {
  const later = vi.fn();
  show();
  down(0);
  update({ cells: cells.map((cell) => ({ ...cell, tone: "brand" as const })), onTrace: later });
  move(1);
  expect(later).toHaveBeenCalledWith([0, 1]);
  update({ disabled: true });
  expect(paths(onTraceEnd)).toEqual([[0, 1]]);
  expect(pan.config.enabled).toBe(false);
  update({});
  down(0); move(1);
  update({ columns: 2 });
  expect(paths(onTraceEnd)).toEqual([[0, 1], []]);
  lift(1);
  expect(onTraceEnd).toHaveBeenCalledTimes(2);
});

it("does not report to a product that took the board away", () => {
  show();
  down(0);
  act(() => tree!.unmount());
  tree = undefined;
  act(() => pan.on.onFinalize!({ ...at(0), state: 3, numberOfPointers: 1 }));
  expect(onTraceEnd).not.toHaveBeenCalled();
});

it("draws the line between the plates and the contents, and announces each cell once", () => {
  const root = show({ line: [0, 1, 5, 99] });
  const path = root.findAll((node) => (node.type as unknown) === "Path");
  expect(path.map((node) => node.props.d)).toEqual(["M23,23L65,23L65,65"]);
  expect(path[0]!.props.strokeWidth).toBeCloseTo(38 * 0.6);
  expect(cellNodes(root, 0)).toHaveLength(1);
  const drawn = root.findAll((node) => typeof node.type === "string" && (node.type as unknown === "Path" || node.props.accessibilityLabel === "cell 0" || node.props.children === "0"));
  // A set, because a text may be more than one host.
  expect([...new Set(drawn.map((node) => (node.type as unknown) === "Path" ? "line" : node.props.accessibilityLabel ? "plate" : "text"))]).toEqual(["plate", "line", "text"]);
  // Without a line the cells are in one layer.
  update({});
  expect(root.findAll((node) => (node.type as unknown) === "Path")).toHaveLength(0);
  expect(cellNodes(root, 0)[0]!.findAll((node) => node.props.children === "0").length).toBeGreaterThan(0);
});

it("does not redraw the plates below a line for a new renderCell", () => {
  const draws = vi.fn();
  const Mark = memo(function Mark({ id }: { id: string }) { draws(id); return null; });
  const root = show({ line: [], renderCell: (cell) => <Mark id={cell.id} /> });
  expect(draws).toHaveBeenCalledTimes(16);
  const plate = cellNodes(root, 0)[0]!.props;
  update({ line: [0], renderCell: (cell) => <Mark id={cell.id} /> });
  expect(cellNodes(root, 0)[0]!.props).toBe(plate);
});

it("outlines a selected filled cell inside it and dims a disabled board", () => {
  const root = show({ disabled: true, line: [0, 1], cells: cells.map((cell, index) => index === 0 ? { ...cell, tone: "category1" as const, selected: true } : cell) });
  const ring = root.findAll((node) => typeof node.type === "string" && flat(node).borderWidth === cellGridRecipe.selected.width && flat(node).top === 2);
  expect(ring).toHaveLength(1);
  expect(flat(cellNodes(root, 0)[0]!).opacity).toBe(cellGridRecipe.disabled.opacity);
  expect(root.findAll((node) => (node.type as unknown) === "Path")[0]!.props.strokeOpacity).toBeCloseTo(0.65 * cellGridRecipe.disabled.opacity);
});

it("draws ten columns on a slot too narrow for them and rejects eleven", () => {
  const root = show({ columns: 10, cells: Array.from({ length: 100 }, (_, index) => ({ id: `c${index}`, accessibilityLabel: `cell ${index}` })) }, 288);
  expect(flat(cellNodes(root, 0)[0]!).width).toBe(24);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => show({ columns: 11 })).toThrow(RangeError);
});

it("makes the same path from assistive activations and ends it with the button", () => {
  const root = show();
  const activate = (index: number) => act(() => cellNodes(root, index)[0]!.props.onAccessibilityAction({ nativeEvent: { actionName: "activate" } }));
  expect(cellNodes(root, 0)[0]!.props).toMatchObject({ accessibilityRole: "button", accessibilityActions: [{ name: "activate" }] });
  expect(doneButtons(root)).toHaveLength(0);
  activate(0); activate(3); activate(15);
  expect(paths(onTrace)).toEqual([[0], [0, 1, 2, 3], [0, 1, 2, 3, 7, 11, 15]]);
  expect(onTraceEnd).not.toHaveBeenCalled();
  act(() => doneButtons(root)[0]!.props.onPress());
  expect(paths(onTraceEnd)).toEqual([[0, 1, 2, 3, 7, 11, 15]]);
  expect(doneButtons(root)).toHaveLength(0);
});

it("uses the iOS activation and keeps that trace open through a touch that takes no cell", () => {
  Platform.OS = "ios";
  const root = show({ cells: cells.map((cell, index) => index === 1 ? { ...cell, readOnly: true } : cell) });
  act(() => cellNodes(root, 0)[0]!.props.onAccessibilityTap());
  // VoiceOver answers a double tap on the wall with a touch at its centre.
  tap(1);
  expect(onTraceEnd).not.toHaveBeenCalled();
  tap(4);
  expect(paths(onTraceEnd)).toEqual([[0], [4]]);
});

it("shows the button from the start with a screen reader, usable once there is a path", async () => {
  vi.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
  const root = show();
  await act(async () => { await Promise.resolve(); });
  expect(doneButtons(root)[0]!.props.accessibilityState).toMatchObject({ disabled: true });
});
