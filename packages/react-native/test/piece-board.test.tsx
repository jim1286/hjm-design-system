import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Platform, StyleSheet, type Animated } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { pieceBoardRecipe } from "@hjmds/design-contracts/components/piece-board";
import { resetDiagnosticsForTest } from "../src/internal/diagnostics.js";
import type { OwnedTouchProps } from "../src/internal/owned-touch.js";
import { PieceBoard, type PieceBoardPiece, type PieceBoardProps } from "../src/piece-board.js";
import { HjmNativeProvider } from "../src/provider.js";

// The board's side of OwnedTouch: a test plays the finger. That the native recognizer wins is not proven here.
const touch = vi.hoisted(() => ({ current: null as OwnedTouchProps | null }));
vi.mock("../src/internal/owned-touch.js", () => ({ OwnedTouch: (props: OwnedTouchProps) => { touch.current = props; return props.children; } }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
beforeEach(() => resetDiagnosticsForTest());
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });

const labels: PieceBoardProps["labels"] = {
  position: (at) => `row ${at.row + 1} column ${at.column + 1}`, tray: "tray", blocked: "not here", place: "place", cancel: "cancel", up: "up", down: "down", left: "left", right: "right",
};
const red: PieceBoardPiece = { id: "red", accessibilityLabel: "red", at: { column: 0, row: 0 } };
// 8 columns in 343pt: cell 38, pitch 42, board from x 1; the middle of a cell is 24 + 42 × index.
const middle = (index: number) => 24 + 42 * index;

function show(props: Partial<PieceBoardProps>, size: { width: number; height: number } | null = { width: 343, height: 0 }) {
  const board = <HjmNativeProvider reducedMotion><PieceBoard label="board" columns={8} rows={8} pieces={[red]} labels={labels} onMove={() => {}} {...props} /></HjmNativeProvider>;
  act(() => { if (tree) tree.update(board); else tree = create(board); });
  if (size) act(() => area().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, ...size } } }));
  return tree!.root;
}
const hosts = (match: (node: ReactTestInstance) => boolean) => tree!.root.findAll((node) => typeof node.type === "string" && match(node));
const area = () => hosts((node) => typeof node.props.onLayout === "function")[0]!;
const pieceView = (name: string) => hosts((node) => String(node.type) === "AnimatedView" && String(node.props.accessibilityLabel).startsWith(name))[0]!;
const button = (name: string) => tree!.root.findAll((node) => node.props.accessibilityLabel === name && typeof node.props.onPress === "function")[0]
  ?? tree!.root.findAll((node) => node.props.children === name && typeof node.props.onPress === "function")[0];
const styleOf = (node: ReactTestInstance) => StyleSheet.flatten(node.props.style) as Record<string, unknown>;
const placeOf = (name: string) => {
  const [x, y] = styleOf(pieceView(name)).transform as [{ translateX: Animated.Value }, { translateY: Animated.Value }];
  return [x.translateX, y.translateY].map((value) => (value as unknown as { current: number }).current);
};
const drag = (from: readonly [number, number], to: readonly [number, number], lifted = true) => {
  act(() => { touch.current!.onDown({ x: from[0], y: from[1] }); touch.current!.onMove({ x: to[0], y: to[1] }); });
  act(() => touch.current!.onEnd({ lifted }));
};
const tap = (x: number, y: number) => act(() => { touch.current!.onDown({ x, y }); touch.current!.onEnd({ lifted: true }); });
const activate = (name: string) => act(() => pieceView(name).props.onAccessibilityAction({ nativeEvent: { actionName: "activate" } }));
// A 1 × 1 piece stands 24pt above the finger: its middle is 24 + 19 over it.
const below = (row: number) => middle(row) + 24 + 19;

it("moves once when the finger lifts, and not at all when the touch was taken away", () => {
  const moved = vi.fn();
  show({ onMove: moved });
  drag([middle(0), middle(0)], [middle(3), below(2)]);
  expect(moved.mock.calls).toEqual([["red", { column: 3, row: 2 }]]);
  drag([middle(0), middle(0)], [middle(3), below(2)], false);
  expect(moved).toHaveBeenCalledTimes(1);
});

it("springs back when the product keeps the piece where it was, even before React drew the pick-up", () => {
  show({});
  const home = placeOf("red");
  act(() => { touch.current!.onDown({ x: middle(0), y: middle(0) }); touch.current!.onMove({ x: middle(3), y: below(2) }); expect(placeOf("red")).not.toEqual(home); touch.current!.onEnd({ lifted: true }); });
  expect(placeOf("red")).toEqual(home);
});

it("survives the held piece being removed or locked mid-drag", () => {
  const moved = vi.fn();
  show({ onMove: moved });
  act(() => { touch.current!.onDown({ x: middle(0), y: middle(0) }); touch.current!.onMove({ x: middle(3), y: below(2) }); });
  show({ onMove: moved, pieces: [] }, null);
  act(() => { touch.current!.onMove({ x: middle(4), y: below(2) }); touch.current!.onEnd({ lifted: true }); });
  expect(moved).not.toHaveBeenCalled();
});

it("drops a board piece on the tray only when it can be removed", () => {
  const moved = vi.fn(), removed = vi.fn();
  show({ onMove: moved, onRemove: removed });
  drag([middle(0), middle(0)], [middle(3), 430]);
  expect(removed.mock.calls).toEqual([["red"]]);
  expect(moved).not.toHaveBeenCalled();
});

it("a tap picks, a second tap places over the tapped cell and a refused cell moves nothing", () => {
  const moved = vi.fn();
  show({ onMove: moved, filled: [{ column: 5, row: 5 }] });
  tap(middle(0), middle(0));
  expect(pieceView("red").props.accessibilityState.selected).toBe(true);
  tap(middle(5) + 14, middle(5));
  expect(moved).not.toHaveBeenCalled();
  expect(pieceView("red").props.accessibilityState.selected).toBe(false);
  tap(middle(0), middle(0));
  tap(middle(4), middle(5));
  expect(moved.mock.calls).toEqual([["red", { column: 4, row: 5 }]]);
});

it("offers the picked piece's action on a second tap, and picks nothing locked", () => {
  const turned = vi.fn();
  show({ pieces: [red, { id: "wall", accessibilityLabel: "wall", at: { column: 4, row: 4 }, locked: true }], pieceAction: { label: "turn", onPress: turned } });
  tap(middle(4), middle(4));
  expect(pieceView("wall").props).toMatchObject({ accessibilityRole: "text", accessibilityState: { selected: false, disabled: false } });
  tap(middle(0), middle(0));
  tap(middle(0), middle(0));
  expect(turned.mock.calls).toEqual([["red"]]);
});

it("gives arrows, place and cancel to an accessibility activation without a screen reader, but not to a finger", () => {
  const moved = vi.fn(), said = vi.spyOn(AccessibilityInfo, "announceForAccessibility");
  show({ onMove: moved, marked: [{ column: 1, row: 0, text: "exit" }], filled: [{ column: 2, row: 0, text: "stone" }] });
  tap(middle(0), middle(0));
  expect(button("right")).toBeUndefined();
  tap(middle(0), middle(0));
  activate("red");
  act(() => button("right")!.props.onPress());
  expect(said).toHaveBeenLastCalledWith("row 1 column 2, exit");
  act(() => button("right")!.props.onPress());
  expect(said).toHaveBeenLastCalledWith("row 1 column 3, stone, not here");
  expect(button("place")!.props.disabled).toBe(true);
  expect(hosts((node) => styleOf(node)?.borderStyle === "dashed")).toHaveLength(1);
  act(() => button("down")!.props.onPress());
  act(() => button("place")!.props.onPress());
  expect(moved.mock.calls).toEqual([["red", { column: 2, row: 1 }]]);
  expect(button("right")).toBeUndefined();
});

it("announces the board as an image beside the pieces, never around them", () => {
  show({});
  const floor = hosts((node) => node.props.accessibilityLabel === "board")[0]!;
  expect(floor.props).toMatchObject({ accessible: true, accessibilityRole: "image" });
  expect(floor.findAll((node) => String(node.props.accessibilityLabel).startsWith("red"))).toHaveLength(0);
  expect(pieceView("red").props.accessibilityLabel).toBe("red, row 1 column 1");
});

it("on iOS answers onAccessibilityTap and lists no unnamed action", () => {
  const os = Platform.OS;
  (Platform as { OS: string }).OS = "ios";
  try {
    show({});
    expect(pieceView("red").props.accessibilityActions).toEqual([]);
    act(() => pieceView("red").props.onAccessibilityTap());
    expect(button("place")).toBeDefined();
  } finally { (Platform as { OS: string }).OS = os; }
});

it("dims a disabled board and keeps a locked piece at full strength", () => {
  show({ disabled: true });
  expect(touch.current!.disabled).toBe(true);
  expect(hosts((node) => styleOf(node)?.opacity === pieceBoardRecipe.disabled.opacity)).toHaveLength(1);
  show({ disabled: false, pieces: [{ ...red, locked: true }] });
  expect(hosts((node) => styleOf(node)?.opacity === pieceBoardRecipe.disabled.opacity)).toHaveLength(0);
});

it("measures the board apart from the buttons, so they fit a bounded height", () => {
  show({}, { width: 343, height: 340 });
  activate("red");
  expect(area().findAll((node) => node.props.accessibilityLabel === "right")).toHaveLength(0);
  act(() => area().props.onLayout({ nativeEvent: { layout: { width: 343, height: 284 } } }));
  const floor = hosts((node) => node.props.accessibilityLabel === "board")[0]!;
  expect(styleOf(floor).height).toBeLessThanOrEqual(284);
});

it("warns once about what it corrected", () => {
  const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
  show({ pieces: [{ ...red, tone: "success" as never }] });
  show({ pieces: [{ ...red, tone: "success" as never }] });
  expect(warned.mock.calls.filter(([text]) => String(text).includes("unknown tone"))).toHaveLength(1);
});
