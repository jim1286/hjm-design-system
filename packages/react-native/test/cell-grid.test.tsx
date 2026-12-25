// CellGrid (beta, 2026-12-08): press arguments, disabled cells, accessibility state, measure-before-draw and keypad
// key height. Node renderer only; the press-retention (slide off cancels) is React Native's Pressable behaviour.
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { memo, useCallback } from "react";
import { cellGridRecipe, resolveCellGridCategoryColors } from "@hjmds/design-contracts/components/cell-grid";
import { THEMES } from "@hjmds/design-contracts/colors";
import { CellGrid, type CellGridCell, type CellGridProps } from "../src/cell-grid.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });

const board: CellGridCell[] = Array.from({ length: 9 }, (_, index) => ({ id: `c${index}`, accessibilityLabel: `cell ${index + 1}`, text: String(index + 1) }));

function render({ pressless = false, ...props }: Partial<CellGridProps> & { pressless?: boolean } = {}, layout: { width: number; height: number } | null = { width: 343, height: 0 }) {
  const all: CellGridProps = { label: "Board", columns: 3, cells: board, ...(pressless ? {} : { onCellPress: () => undefined }), ...props };
  act(() => { tree = create(<HjmNativeProvider reducedMotion theme="light"><CellGrid {...all} /></HjmNativeProvider>); });
  if (layout) {
    const slot = tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === all.label)[0]!;
    act(() => slot.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, ...layout } } }));
  }
  return tree!;
}
const cellsOf = (root: ReactTestRenderer) => root.root.findAll((node) => typeof node.type === "string" && node.props.accessibilityRole === "button");
const flat = (node: ReactTestInstance) => (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;

it("draws nothing before its slot is measured", () => {
  const root = render({}, null);
  expect(cellsOf(root)).toHaveLength(0);
});

it("reports the pressed and long-pressed cell id and index", () => {
  const press = vi.fn(), longPress = vi.fn();
  const root = render({ onCellPress: press, onCellLongPress: longPress });
  const cells = root.root.findAllByType(Pressable);
  expect(cells).toHaveLength(9);
  act(() => cells[4]!.props.onPress());
  act(() => cells[7]!.props.onLongPress());
  expect(press).toHaveBeenCalledWith("c4", 4);
  expect(longPress).toHaveBeenCalledWith("c7", 7);
  // Without a long-press handler the cell does not take long presses.
  const plain = render({ onCellPress: press });
  expect(plain.root.findAllByType(Pressable)[0]!.props.onLongPress).toBeUndefined();
});

it("calls the latest callback without redrawing the cells", () => {
  const first = vi.fn(), second = vi.fn();
  const root = render({ onCellPress: first });
  act(() => root.update(<HjmNativeProvider reducedMotion theme="light"><CellGrid label="Board" columns={3} cells={board} onCellPress={second} /></HjmNativeProvider>));
  act(() => root.root.findAllByType(Pressable)[0]!.props.onPress());
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledWith("c0", 0);
});

it("announces selected and disabled cells and does not press a disabled one", () => {
  const cells = board.map((cell, index) => index === 0 ? { ...cell, selected: true } : index === 1 ? { ...cell, disabled: true } : cell);
  const root = render({ cells });
  const hosts = cellsOf(root);
  expect(hosts[0]!.props.accessibilityState).toEqual({ selected: true, disabled: false });
  expect(hosts[1]!.props.accessibilityState).toEqual({ selected: false, disabled: true });
  expect(hosts[0]!.props.accessibilityLabel).toBe("cell 1");
  const pressables = root.root.findAllByType(Pressable);
  expect(pressables[1]!.props.disabled).toBe(true);
  expect(flat(hosts[1]!).opacity).toBe(cellGridRecipe.disabled.opacity);
  // A disabled grid disables every cell.
  const off = render({ disabled: true });
  expect(cellsOf(off).every((node) => node.props.accessibilityState.disabled === true)).toBe(true);
});

it("sizes cells from its own slot, floors them and keeps the board out of RTL mirroring", () => {
  const root = render({ columns: 3 });
  const cells = cellsOf(root);
  // (343 − 4·2 − 4·2) / 3 = 109
  expect(flat(cells[0]!)).toMatchObject({ width: 109, height: 109 });
  const boardView = root.root.findAll((node) => node.type === View && flat(node).flexWrap === "wrap")[0]!;
  expect(flat(boardView)).toMatchObject({ direction: "ltr", width: 109 * 3 + 4 * 2 + 8 });
});

it("draws keypad keys at least the large button height with tabular digits", () => {
  const keys = Array.from({ length: 12 }, (_, index) => ({ id: `k${index}`, accessibilityLabel: String(index), text: String(index) }));
  const root = render({ variant: "keypad", columns: 3, cells: keys }, { width: 180, height: 0 });
  const cells = cellsOf(root);
  expect(flat(cells[0]!).height).toBeGreaterThanOrEqual(52);
  expect(root.root.findAllByType(Text)[0]!.props.numeric).toBe("tabular");
});

it("rejects invalid grids before drawing", () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => render({ columns: 12 })).toThrow(RangeError);
  expect(() => render({ cells: [...board, { id: "c0", accessibilityLabel: "dup" }] })).toThrow(TypeError);
  spy.mockRestore();
});

// Design 2 §1 (2026-12-08): renderCell appearance, quiet/category tones, display-only grids and readOnly cells.
it("keeps a cell's text where renderCell returns null or undefined", () => {
  const cells: CellGridCell[] = [
    { id: "7", accessibilityLabel: "7", text: "7" },
    { id: "8", accessibilityLabel: "8", text: "8" },
    { id: "back", accessibilityLabel: "Delete" },
  ];
  const root = render({ cells, renderCell: cell => cell.id === "back" ? <View testID="delete-icon" /> : cell.id === "7" ? null : undefined });
  expect(root.root.findAllByType(Text).map(node => node.props.children)).toEqual(["7", "8"]);
  expect(root.root.findAll(node => node.props.testID === "delete-icon" && typeof node.type === "string")).toHaveLength(1);
});

it("hands renderCell the cell's content ink, glyph size and stroke", () => {
  const seen: Record<string, unknown> = {};
  const cells: CellGridCell[] = [
    { id: "n", accessibilityLabel: "n", tone: "neutral" },
    { id: "b", accessibilityLabel: "b", tone: "brand" },
    { id: "c", accessibilityLabel: "c", tone: "category3" },
  ];
  render({ cells, renderCell: (cell, _index, appearance) => { seen[cell.id] = appearance; return null; } });
  // 343 / 3 columns → 109pt cells, at least the touch target, so glyph.md.
  expect(seen.n).toEqual({ color: THEMES.light.text, size: 24, strokeWidth: 2 });
  expect(seen.b).toEqual({ color: THEMES.light.onPrimary, size: 24, strokeWidth: 2 });
  expect(seen.c).toEqual({ color: resolveCellGridCategoryColors("category3", "light", THEMES.light).content, size: 24, strokeWidth: 2 });
});

it("draws a grid without press callbacks as text cells with no buttons", () => {
  const root = render({ pressless: true });
  expect(cellsOf(root)).toHaveLength(0);
  expect(root.root.findAllByType(Pressable)).toHaveLength(0);
  const texts = root.root.findAll((node) => typeof node.type === "string" && node.props.accessibilityRole === "text" && node.props.accessible === true);
  expect(texts).toHaveLength(9);
  expect(texts[2]!.props.accessibilityLabel).toBe("cell 3");
});

it("rejects a keypad without onCellPress", () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => render({ variant: "keypad", pressless: true })).toThrow(new TypeError("CellGrid keypad needs onCellPress"));
  spy.mockRestore();
});

it("does not press a readOnly cell, does not dim it, and still presses its neighbour", () => {
  const press = vi.fn();
  const cells = board.map((cell, index) => index === 0 ? { ...cell, readOnly: true } : index === 1 ? { ...cell, readOnly: true, disabled: true, selected: true } : cell);
  const root = render({ cells, onCellPress: press });
  const readOnly = root.root.findAll((node) => typeof node.type === "string" && node.props.accessibilityRole === "text" && node.props.accessible === true);
  expect(readOnly).toHaveLength(2);
  expect(readOnly[0]!.props.onPress).toBeUndefined();
  expect(flat(readOnly[0]!).opacity).toBe(1);
  expect(flat(readOnly[1]!).opacity).toBe(cellGridRecipe.disabled.opacity);
  expect(readOnly[1]!.props.accessibilityState).toEqual({ selected: true, disabled: true });
  const pressables = root.root.findAllByType(Pressable);
  expect(pressables).toHaveLength(7);
  act(() => pressables[0]!.props.onPress());
  expect(press).toHaveBeenCalledWith("c2", 2);
});

it("outlines a selected brand or category cell with its content ink and a neutral one with the brand stroke", () => {
  const cells: CellGridCell[] = board.map((cell, index) => ({ ...cell, selected: index < 3, tone: index === 0 ? "brand" : index === 1 ? "category1" : "neutral" }));
  const root = render({ cells });
  const rings = root.root.findAll((node) => typeof node.type === "string" && flat(node).borderWidth === cellGridRecipe.selected.width);
  expect(rings).toHaveLength(3);
  expect(flat(rings[0]!).borderColor).toBe(THEMES.light.onPrimary);
  expect(flat(rings[1]!).borderColor).toBe(resolveCellGridCategoryColors("category1", "light", THEMES.light).content);
  expect(flat(rings[2]!).borderColor).toBe(THEMES.light.contentBrand);
});

it("moves the outline of a filled cell inside only with selectedEdge=\"inset\"", () => {
  const cells: CellGridCell[] = board.map((cell, index) => ({ ...cell, selected: index < 2, tone: index === 0 ? "category1" : "neutral" }));
  const rings = (root: ReactTestRenderer) => root.root.findAll((node) => typeof node.type === "string" && flat(node).borderWidth === cellGridRecipe.selected.width).map(flat);
  const flush = rings(render({ cells }));
  expect(flush.map(({ top, left }) => [top, left])).toEqual([[0, 0], [0, 0]]);
  expect(rings(render({ cells, selectedEdge: "flush" }))).toEqual(flush);
  const [filled, neutral] = rings(render({ cells, selectedEdge: "inset" }));
  expect(filled).toEqual({ ...flush[0], top: 2, right: 2, bottom: 2, left: 2, borderRadius: (flush[0]!.borderRadius as number) - 2 });
  expect(neutral).toEqual(flush[1]);
});

it("leaves a quiet board place unpainted and gives a quiet key the digit key's surface with a hairline", () => {
  const cells: CellGridCell[] = board.map((cell) => ({ ...cell, tone: "quiet" }));
  const boardRoot = render({ cells });
  expect(flat(cellsOf(boardRoot)[0]!).backgroundColor).toBeUndefined();
  const keys = Array.from({ length: 12 }, (_, index) => ({ id: `k${index}`, accessibilityLabel: String(index), text: String(index), tone: "quiet" as const }));
  const keypad = render({ variant: "keypad", columns: 3, cells: keys }, { width: 300, height: 0 });
  expect(flat(cellsOf(keypad)[0]!)).toMatchObject({ backgroundColor: THEMES.light.surface, borderWidth: cellGridRecipe.border.width, borderColor: THEMES.light.border });
});

it("does not redraw a cell rebuilt with the same readOnly value", () => {
  const draws = vi.fn();
  const Mark = memo(function Mark({ id }: { id: string }) { draws(id); return null; });
  function Host({ tick }: { tick: number }) {
    const renderCell = useCallback((cell: CellGridCell) => <Mark id={cell.id} />, []);
    const cells = board.map((cell) => ({ ...cell, readOnly: true, text: `${cell.text}` }));
    void tick;
    return <CellGrid label="Board" columns={3} cells={cells} renderCell={renderCell} />;
  }
  act(() => { tree = create(<HjmNativeProvider reducedMotion theme="light"><Host tick={0} /></HjmNativeProvider>); });
  const slot = tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "Board")[0]!;
  act(() => slot.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 343, height: 0 } } }));
  const before = draws.mock.calls.length;
  expect(before).toBe(9);
  act(() => tree!.update(<HjmNativeProvider reducedMotion theme="light"><Host tick={1} /></HjmNativeProvider>));
  expect(draws.mock.calls.length).toBe(before);
});
