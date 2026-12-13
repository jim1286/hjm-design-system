import { createRef, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { layout } from "@hjmds/design-contracts/foundations";
import { listRowRecipe } from "@hjmds/design-contracts/recipes";
import { HjmNativeProvider } from "../src/provider.js";
import { ScreenLayout } from "../src/screens.js";
import { Sheet, SheetScrollView } from "../src/overlays.js";
import { VirtualList, type VirtualListHandle } from "../src/virtual-list.js";

// 2026-12-08 HJM extension design 2 §3-8: slot filling, named row heights, the scroll handle, body room and the
// screen/sheet hosts. Fixed `height`/numeric `rowHeight` calls stay covered by data-layouts.test.tsx.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });
const items = Array.from({ length: 40 }, (_, index) => `row-${index}`);
const list = (props: Partial<Parameters<typeof VirtualList<string>>[0]> = {}) =>
  <VirtualList items={items} keyExtractor={item => item} rowHeight="singleLine" label="Rows" renderItem={item => <Text>{item}</Text>} {...props} />;
function render(children: ReactNode, createNodeMock?: (element: { type: unknown }) => unknown) {
  act(() => { tree = create(<HjmNativeProvider reducedMotion>{children}</HjmNativeProvider>, createNodeMock ? { createNodeMock } : undefined); });
}
// The measuring slot: the empty flex View VirtualList renders before its first layout.
const slot = () => tree!.root.find(node => String(node.type) === "View" && typeof node.props.onLayout === "function"
  && node.props.style?.flex === 1 && node.props.style?.minHeight === 0 && node.children.length === 0);
function layOut(height: number) {
  act(() => slot().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height } } }));
}

it("fills its slot and sizes the first screenful from the first layout", () => {
  render(<View style={{ height: 600 }}>{list()}</View>);
  expect(tree!.root.findAllByType(FlatList)).toHaveLength(0);
  layOut(560);
  const flat = tree!.root.findByType(FlatList);
  expect(flat.props.style).toMatchObject({ flex: 1, minHeight: 0 });
  expect(flat.props.initialNumToRender).toBe(Math.ceil(560 / layout.rowHeight.singleLine) + 3);
});

it("refuses an unbounded fill slot", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(<View>{list()}</View>);
  expect(() => layOut(0)).toThrow("VirtualList without height needs a bounded slot");
});

it("uses the named two-line height for the row frame and getItemLayout", () => {
  render(list({ rowHeight: "twoLine", height: 300 }));
  const flat = tree!.root.findByType(FlatList);
  expect(flat.props.getItemLayout(null, 2)).toEqual({ length: 68, offset: 136, index: 2 });
  const row = flat.props.renderItem({ item: "row-0", index: 0 });
  expect(row.props.style).toEqual({ height: 68 });
});

it("forwards the three scroll handle methods to FlatList", () => {
  const ref = createRef<VirtualListHandle>();
  const offset = vi.fn(), index = vi.fn(), end = vi.fn();
  // The FlatList test double is a host element; its ref resolves to this node mock.
  render(list({ height: 300, scrollRef: ref }), element => element.type === "FlatList" ? { scrollToOffset: offset, scrollToIndex: index, scrollToEnd: end } : null);
  ref.current!.scrollToOffset({ offset: 0, animated: false });
  ref.current!.scrollToIndex({ index: 12 });
  ref.current!.scrollToEnd();
  expect(offset).toHaveBeenCalledWith({ offset: 0, animated: false });
  expect(index).toHaveBeenCalledWith({ index: 12 });
  expect(end).toHaveBeenCalledWith(undefined);
});

it("reaches across the content body gutter in a scroll=content ScreenLayout", () => {
  render(<ScreenLayout title="Rows" scroll="content">{list()}</ScreenLayout>);
  layOut(500);
  const flat = tree!.root.findByType(FlatList);
  const gutter = -flat.props.style.marginHorizontal;
  expect(gutter).toBeGreaterThanOrEqual(listRowRecipe.surfaceBleed);
  expect(StyleSheet.flatten(flat.props.contentContainerStyle)).toEqual({ paddingHorizontal: gutter });
});

it("throws when filling a screen-scrolled ScreenLayout body", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<ScreenLayout title="Rows" scroll="screen">{list()}</ScreenLayout>)).toThrow("VirtualList needs ScreenLayout scroll=\"content\"");
});

it("scrolls through SheetScrollView inside a Sheet and a plain ScrollView elsewhere", () => {
  render(<Sheet open title="Rows" closeLabel="Close" onOpenChange={() => {}}>{list({ height: 300 })}</Sheet>);
  const inSheet = tree!.root.findByType(FlatList).props.renderScrollComponent({ style: { height: 300 } });
  expect(inSheet.type).toBe(SheetScrollView);
  act(() => tree!.unmount()); tree = undefined;
  render(list({ height: 300 }));
  expect(tree!.root.findByType(FlatList).props.renderScrollComponent).toBeUndefined();
});

it("moves a list's horizontal reach onto the SheetScrollView responder wrapper", () => {
  render(<Sheet open title="Rows" closeLabel="Close" onOpenChange={() => {}}><SheetScrollView testID="rows" style={{ flex: 1, marginHorizontal: -16 }}><View /></SheetScrollView></Sheet>);
  const scroller = tree!.root.find(node => typeof node.type === "string" && node.props.testID === "rows");
  const wrapper = tree!.root.findAll(node => typeof node.type === "string" && typeof node.props.onTouchStartCapture === "function"
    && node.findAll(child => child === scroller).length > 0).at(-1)!;
  expect(wrapper.props.style).toEqual({ flexShrink: 1, minHeight: 0, flex: 1, marginHorizontal: -16 });
  expect(StyleSheet.flatten(scroller.props.style)).toMatchObject({ flex: 1, marginHorizontal: 0 });
});
