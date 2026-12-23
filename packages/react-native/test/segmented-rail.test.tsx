import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { expect, it, vi } from "vitest";
import { SegmentedControl } from "../src/inputs.js";
import { Button } from "../src/actions.js";
import { HjmNativeProvider } from "../src/provider.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("keeps actions outside the scrolled radio group and reveals layout/focus targets", () => {
  const changed = vi.fn(), added = vi.fn(), scrollTo = vi.fn(); let tree!: ReactTestRenderer;
  const ui = (value:string) => <HjmNativeProvider><SegmentedControl label="Place" presentation="pills" overflow="scroll" value={value} onValueChange={changed}
    items={[{value:"a",label:"A",accessibilityLabel:"Alpha metric"},{value:"b",label:"Beta"}]} actions={<Button onPress={added}>Add</Button>} /></HjmNativeProvider>;
  try {
    act(() => { tree = create(ui("b"), {createNodeMock: node => node.type === "ScrollView" ? {scrollTo} : {}}); });
    const rail = tree.root.findByType(ScrollView);
    const radio = tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio");
    expect(radio[0]!.props.accessibilityLabel).toBe("Alpha metric");
    expect(radio[1]!.props.accessibilityLabel).toBe("Beta");
    const options = () => tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio");
    act(() => {
      rail.props.onLayout({nativeEvent:{layout:{width:120}}});
      options()[0]!.props.onLayout({nativeEvent:{layout:{x:0,y:0,width:90,height:44}}});
      options()[1]!.props.onLayout({nativeEvent:{layout:{x:100,y:0,width:90,height:44}}});
    });
    expect(scrollTo).toHaveBeenLastCalledWith({x:70,animated:false});
    const group = tree.root.findAllByType(View).find(node => node.props.accessibilityRole === "radiogroup")!;
    expect(group.findAllByType(Pressable)).toHaveLength(2);
    act(() => options()[0]!.props.onFocus()); expect(scrollTo).toHaveBeenLastCalledWith({x:0,animated:false});
    act(() => options()[0]!.props.onPress()); expect(changed).toHaveBeenCalledWith("a");
    const action = tree.root.findAllByType(Pressable).find(node => node.props.accessibilityRole !== "radio")!;
    act(() => action.props.onPress()); expect(added).toHaveBeenCalledOnce(); expect(changed).toHaveBeenCalledTimes(1);
  } finally { act(() => tree.unmount()); }
});
it("selects no pill for a controlled null value and still reports a press (2026-11-04 paged season filter)", () => {
  const changed = vi.fn(); let tree!: ReactTestRenderer;
  const items = [{ value: "2019", label: "2019" }, { value: "2018", label: "2018" }];
  try {
    act(() => { tree = create(<HjmNativeProvider><SegmentedControl label="Season" presentation="pills" value={null} onValueChange={changed} items={items} /></HjmNativeProvider>); });
    const options = tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio");
    expect(options.map(node => node.props.accessibilityState?.selected ?? node.props.accessibilityState?.checked)).toEqual([false, false]);
    act(() => options[1]!.props.onPress()); expect(changed).toHaveBeenCalledWith("2018");
    // Moving between a chosen value and no selection keeps the control controlled.
    act(() => tree.update(<HjmNativeProvider><SegmentedControl label="Season" presentation="pills" value="2019" onValueChange={changed} items={items} /></HjmNativeProvider>));
    act(() => tree.update(<HjmNativeProvider><SegmentedControl label="Season" presentation="pills" value={null} onValueChange={changed} items={items} /></HjmNativeProvider>));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let wrong: ReactTestRenderer | undefined;
    expect(() => act(() => { wrong = create(<HjmNativeProvider><SegmentedControl label="View" value={null} items={items} /></HjmNativeProvider>); })).toThrow(/only for pills/);
    wrong?.unmount(); consoleError.mockRestore();
  } finally { act(() => tree.unmount()); }
});

it.each(["pills", "connected", "text"] as const)("keeps the %s ScrollView and its offset when actions come and go", presentation => {
  const scrollTo = vi.fn(), mounted = vi.fn(); let tree!: ReactTestRenderer;
  const items = Array.from({ length: 8 }, (_, index) => ({ value: String(index), label: String(index) }));
  const ui = (actions: boolean) => <HjmNativeProvider><SegmentedControl testID="rail" label="Place" presentation={presentation} overflow="scroll" value="4" onValueChange={() => {}} items={items} layoutStyle={{ marginTop: 12 }}
    actions={actions ? <Button onPress={() => {}}>Add</Button> : undefined} /></HjmNativeProvider>;
  const rail = () => tree.root.findByType(ScrollView).props;
  const viewport = (width: number) => act(() => rail().onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height: 44 } } }));
  const frame = () => tree.root.findAllByType(View).find(node => node.props.testID === "rail")!;
  const group = () => tree.root.findAllByType(View).filter(node => node.props.accessibilityRole === "radiogroup");
  act(() => { tree = create(ui(false), { createNodeMock: node => { if (node.type !== "ScrollView") return {}; mounted(); return { scrollTo }; } }); });
  viewport(390);
  tree.root.findAllByType(Pressable).forEach((option, index) => act(() => option.props.onLayout({ nativeEvent: { layout: { x: index * 100, y: 0, width: 92, height: 44 } } })));
  act(() => rail().onScroll({ nativeEvent: { contentOffset: { x: 102 } } }));
  // Alone, the radio group itself carries the test id and the product's layout.
  expect(group()).toEqual([frame()]);
  expect(StyleSheet.flatten(frame().props.style)).toEqual({ flexGrow: 0, marginTop: 12 });
  scrollTo.mockClear();
  act(() => tree.update(ui(true)));
  expect(mounted).toHaveBeenCalledOnce();
  expect(group()).toHaveLength(1); expect(group()[0]).not.toBe(frame());
  expect(StyleSheet.flatten(frame().props.style)).toMatchObject({ flexDirection: "row", marginTop: 12 });
  // The actions narrow the row; the chosen one was whole, so it follows.
  viewport(338);
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 154, animated: false });
  act(() => tree.update(ui(false)));
  expect(mounted).toHaveBeenCalledOnce();
  act(() => tree.unmount());
});
