import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Platform, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { PatternBoard, type PatternBoardProps } from "../src/pattern-board.js";
import { HjmNativeProvider } from "../src/provider.js";

// As cell-trace.test.tsx: a test plays the touch through what the builder recorded. The board has two touch areas, the whole
// picture and then the window, so each gesture keeps its own handlers and is read from its detector.
type TouchEvent = Readonly<{ x: number; y: number; state?: number; numberOfPointers?: number }>;
type Recorded = Record<string, (at: TouchEvent, success?: boolean) => void>;
vi.mock("react-native-gesture-handler", () => {
  const Pan = () => {
    const gesture: Record<string, unknown> = {};
    for (const name of ["runOnJS", "minDistance", "maxPointers", "enabled"]) gesture[name] = () => gesture;
    for (const name of ["onBegin", "onUpdate", "onEnd", "onFinalize"]) gesture[name] = (handler: unknown) => { gesture[`$${name}`] = handler; return gesture; };
    return gesture;
  };
  const Children = ({ children }: { children: React.ReactNode }) => children;
  return { Gesture: { Pan }, GestureDetector: Children, GestureHandlerRootView: Children, State: { FAILED: 1, CANCELLED: 3, END: 5 } };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; Platform.OS = "android"; });

const onPaint = vi.fn(), onWindowChange = vi.fn();
const empty = Array<string | null>(1600).fill(null);
const colors = [{ id: "red", color: "#d94f4f", symbol: "R" }];
const labels: PatternBoardProps["labels"] = {
  cell: ({ column, row, color, current }) => `${row},${column} ${color?.id ?? "empty"}${current ? " now" : ""}`,
  window: ({ column, row }) => `window ${row},${column}`, up: "up", down: "down", left: "left", right: "right",
};
const element = (props: Partial<PatternBoardProps>) => (
  <HjmNativeProvider reducedMotion theme="light"><PatternBoard label="도안" columns={40} rows={40} cells={empty} colors={colors} labels={labels} paint="red" onPaint={onPaint} onWindowChange={onWindowChange} {...props} /></HjmNativeProvider>
);
function show(props: Partial<PatternBoardProps> = {}) {
  onPaint.mockClear(); onWindowChange.mockClear();
  act(() => { tree = create(element(props)); });
  const slot = tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "도안")[0]!;
  act(() => slot.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 343, height: 0 } } }));
}
const update = (props: Partial<PatternBoardProps>) => act(() => tree!.update(element(props)));
const hosts = (label: string) => tree!.root.findAll((node) => typeof node.type === "string" && node.props.accessibilityLabel === label);
const gestures = () => tree!.root.findAll((node) => node.props.gesture !== undefined).map((node) => node.props.gesture as Recorded);
const windowTouch = () => gestures().at(-1)!;
/** 343pt: 38pt cells, 4pt gap and padding, so the centre of column c is 23 + 42c. */
const at = (row: number, column: number) => ({ x: 23 + 42 * column, y: 23 + 42 * row });
const down = (row: number, column: number) => act(() => windowTouch().$onBegin!(at(row, column)));
const move = (row: number, column: number) => act(() => windowTouch().$onUpdate!(at(row, column)));
const lift = (row: number, column: number) => act(() => { const touch = windowTouch(); touch.$onEnd!(at(row, column), true); touch.$onFinalize!({ ...at(row, column), state: 5, numberOfPointers: 0 }); });

it("shows the stroke while it is drawn and gives it once, as cells of the pattern", () => {
  show({ initialWindow: { column: 10, row: 20 } });
  down(0, 0); move(0, 2);
  expect(hosts("20,12 red")).toHaveLength(1);
  expect(onPaint).not.toHaveBeenCalled();
  move(0, 1); lift(0, 1);
  expect(onPaint.mock.calls).toEqual([[[810, 811, 812], "red"]]);
  expect(hosts("20,12 empty")).toHaveLength(1);
});

it("draws 64 cells and a picture, not 1,600 views", () => {
  show({ cells: empty.map((_, index) => (index < 80 ? "red" : null)) });
  const cells = tree!.root.findAll((node) => typeof node.type === "string" && node.props.accessible === true && /^\d+,\d+ /.test(String(node.props.accessibilityLabel)));
  expect(cells).toHaveLength(64);
  const paths = tree!.root.findAll((node) => typeof node.type === "string" && node.props.d === "M0 0h40v2h-40z");
  expect(paths).toHaveLength(1);
});

it("moves the window with the current row and ends a stroke that was under way", () => {
  show({ currentRow: 10 });
  expect(hosts("10,0 empty now")).toHaveLength(1);
  down(0, 0);
  update({ currentRow: 20 });
  expect(onPaint.mock.calls).toEqual([[[240], "red"]]);
  expect(onWindowChange.mock.calls).toEqual([[{ column: 0, row: 16 }]]);
  move(3, 3);
  expect(onPaint).toHaveBeenCalledTimes(1);
  update({ currentRow: 40 });
  expect(hosts("16,0 empty")).toHaveLength(1);
});

it("moves the window under a finger on the picture", () => {
  show();
  act(() => gestures()[0]!.$onBegin!({ x: 8 + 80, y: 8 + 80 }));
  expect(hosts("window 16,16")).toHaveLength(1);
});

it.each(["ios", "android"] as const)("paints one cell for a screen reader (%s)", (os) => {
  Platform.OS = os;
  show();
  const cell = hosts("1,1 empty")[0]!;
  act(() => (os === "ios" ? cell.props.onAccessibilityTap() : cell.props.onAccessibilityAction({ nativeEvent: { actionName: "activate" } })));
  expect(onPaint.mock.calls).toEqual([[[41], "red"]]);
});

it("shows a small pattern whole, and only reads without onPaint", () => {
  show({ columns: 6, rows: 5, cells: Array(30).fill("red") });
  expect(hosts("window 0,0")).toHaveLength(0);
  expect(hosts("up")).toHaveLength(0);
  expect(hosts("4,5 red")).toHaveLength(1);
  act(() => tree!.update(<HjmNativeProvider reducedMotion theme="light"><PatternBoard label="도안" columns={6} rows={5} cells={Array(30).fill("red")} colors={colors} labels={labels} /></HjmNativeProvider>));
  expect(hosts("4,5 red")[0]!.props.accessibilityRole).toBe("text");
});
