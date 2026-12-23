// Third review round of the redesign on real screens (2026-12-23), the Native half.
import { Activity, Suspense, useContext, useState, type Context, type ReactNode } from "react";
import { act, create, type ReactTestInstance } from "react-test-renderer";
import { Animated, FlatList, I18nManager, Image, Modal, Pressable, ScrollView, StyleSheet, Text as NativeText, TextInput, View } from "react-native";
import { expect, it, vi } from "vitest";
import { chatMessageRecipe } from "@hjmds/design-contracts/screen-patterns";
import { control, spacing } from "@hjmds/design-contracts/foundations";
import { IconButton } from "../src/actions.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { AlertDialog, Dialog, ImmersiveOverlay, Sheet } from "../src/overlays.js";
import { ContextMenu } from "../src/context-menu.js";
import { KeyboardAvoidanceContext } from "../src/keyboard.js";
import { ImageChoiceGroup } from "../src/image-choice.js";
import { CheckboxGroup, RadioGroup, SegmentedControl } from "../src/inputs.js";
import { BottomNavigation, Tabs } from "../src/navigation.js";
import { Combobox, Select } from "../src/forms.js";
import { Card } from "../src/data-display.js";
import { Slider } from "../src/slider.js";
import { SpinWheel } from "../src/spin-wheel.js";
import Svg, { Path } from "react-native-svg";
import { AvatarSlotContext } from "../src/internal/avatar-slot.js";
import { BottomNavigationInsetContext, BottomNavigationInsetReporterContext } from "../src/internal/bottom-navigation-inset.js";
import { OverviewScreen } from "../src/design-profile.js";
import { MessageReactions } from "../src/internal/message-reactions.js";
import { RaisedSurfaceContext } from "../src/internal/raised-surface.js";
import { VirtualList } from "../src/virtual-list.js";
import { FilledSlotContext } from "../src/internal/filled-slot.js";
import { HiddenPaneContext } from "../src/internal/hidden-pane.js";
import { ScreenBodyInsetContext, ScreenBodyScrollContext, ScreenBodyViewportContext } from "../src/internal/screen-body-inset.js";
import { ScreenFooterContext, ScreenHeaderEdgeReporterContext } from "../src/internal/screen-footer.js";
import { ContentBelowReporterContext } from "../src/internal/scroll-edge-fade.js";
import { SheetBodyScrollContext } from "../src/internal/sheet-body-scroll.js";
import { noFrameEdges, RowFrameEdgesContext, SurfaceFrameContext } from "../src/internal/surface-frame.js";
import { InheritedTextAlignContext } from "../src/internal/text-align.js";
import { InheritedTextColorContext } from "../src/internal/text-colors.js";
import { Text, Surface } from "../src/primitives.js";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { CodeBlock } from "../src/code-block.js";
import { Avatar, List, ListRow } from "../src/data-display.js";
import { ChatMessage, MessageComposer, ScreenLayout } from "../src/screens.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const wrap = (ui: ReactNode, direction: "ltr" | "rtl" = "ltr") => <HjmNativeProvider direction={direction}>{ui}</HjmNativeProvider>;
const mount = (ui: ReactNode, direction?: "ltr" | "rtl") => { let tree!: ReturnType<typeof create>; act(() => { tree = create(wrap(ui, direction)); }); return tree; };
const flat = (node: ReactTestInstance) => StyleSheet.flatten(node.props.style as never) as Record<string, any>;
const byId = (root: ReactTestInstance, id: string) => root.findAll(node => node.props.testID === id)[0]!;
const range = (node: ReactTestInstance) => flat(node).transform[0].translateX.configuration.outputRange as number[];
const parentView = (node: ReactTestInstance) => { let at = node.parent!; while (at.type !== View) at = at.parent!; return at; };
const layOutRail = (root: ReactTestInstance) => act(() => root.find(node => node.type === View && node.props.accessibilityRole === "progressbar").props.onLayout({ nativeEvent: { layout: { width: 300 } } }));

it.each([["ltr", 1], ["rtl", -1]] as const)("moves the value on the marker's own value, inside both edges (%s)", (direction, sign) => {
  const tree = mount(<JourneyProgress label="Way" progress={0.4} certainty="confirmed" marker={null} valueLabel="40%" />, direction);
  expect(flat(byId(tree.root, "hjm-journey-value")).opacity).toBe(0);
  layOutRail(tree.root);
  act(() => byId(tree.root, "hjm-journey-value").props.onLayout({ nativeEvent: { layout: { width: 60 } } }));
  const value = byId(tree.root, "hjm-journey-value"), marker = byId(tree.root, "hjm-journey-marker");
  expect(flat(value).opacity).toBe(1);
  expect(range(value).map(Math.abs)).toEqual([0, 240]);
  expect(Math.sign(range(value)[1]!)).toBe(sign);
  const source = (node: ReactTestInstance) => flat(node).transform[0].translateX.source;
  expect(source(value)).toBe(source(marker));
  act(() => tree.unmount());
});

it("never fills the destination ahead of the marker", () => {
  const tree = mount(<JourneyProgress label="Way" progress={1} certainty="confirmed" marker={null} />);
  layOutRail(tree.root);
  const dot = flat(byId(tree.root, "hjm-journey-destination"));
  expect(dot.backgroundColor).not.toBe(dot.borderColor);
  act(() => tree.unmount());
});

it("centres the dialog title's first line on the close target", () => {
  const tree = mount(<Dialog open title="Title" closeLabel="Close" onOpenChange={() => {}} />);
  const slot = parentView(tree.root.findByType(IconButton));
  expect(flat(slot).margin).toBe(-spacing.xs);
  const title = parentView(slot).findAll(node => node.type === View && flat(node)?.minHeight !== undefined)[0]!;
  expect(flat(title)).toMatchObject({ minHeight: control.minTouchTarget - spacing.xs * 2, justifyContent: "center" });
  act(() => tree.unmount());
});

it("grows the reply card outward so the input keeps its width", () => {
  const composer = (reply: boolean) => <MessageComposer label="Message" sendLabel="Send" value="" onValueChange={() => {}} onSend={() => {}}
    {...(reply ? { replyTo: { author: "A", excerpt: "B", cancelLabel: "Cancel", onCancel: () => {} } } : {})} />;
  const tree = mount(composer(false));
  act(() => tree.update(wrap(composer(true))));
  const plate = byId(tree.root, "hjm-composer-reply-card");
  expect(flat(plate)).toMatchObject({ position: "absolute", start: -spacing.sm, end: -spacing.sm });
  const card = flat(parentView(plate));
  expect(card.paddingVertical).toBe(spacing.sm);
  expect([card.padding, card.paddingHorizontal]).toEqual([undefined, undefined]);
  act(() => tree.unmount());
});

it("sizes options on a wrapping line by their content, so the group keeps no empty lines", () => {
  const items = [{ value: "yes", label: "Going" }, { value: "no", label: "Away" }];
  const labelGrow = (ui: ReactNode) => {
    const tree = mount(ui);
    const grow = tree.root.findAll(node => node.type === View && flat(node)?.flexShrink === 1 && flat(node)?.minWidth === 0).map(node => flat(node).flexGrow);
    act(() => tree.unmount());
    return grow;
  };
  expect(labelGrow(<RadioGroup label="Answer" orientation="horizontal" presentation="plain" items={items} value={null} />)).toEqual([0, 0]);
  expect(labelGrow(<RadioGroup label="Answer" orientation="horizontal" items={items} value={null} />)).toEqual([0, 0]);
  expect(labelGrow(<CheckboxGroup label="Answer" orientation="horizontal" items={items.map(({ value, label }) => ({ id: value, label }))} />)).toEqual([0, 0]);
  expect(labelGrow(<RadioGroup label="Answer" items={items} value={null} />)).toEqual([1, 1]);
});

it("centres an image in its tile and leaves its size to the image", () => {
  const items = [{ id: "fill", label: "Fill", image: <View testID="fill" style={{ width: "100%", height: "100%" }} /> }, { id: "fixed", label: "Fixed", image: <View testID="fixed" style={{ width: 40, height: 40 }} /> }];
  const tree = mount(<ImageChoiceGroup label="Images" selectionMode="single" value={null} onValueChange={() => {}} items={items} />);
  act(() => tree.root.find(node => node.type === View && node.props.accessibilityRole === "radiogroup").props.onLayout({ nativeEvent: { layout: { width: 300 } } }));
  for (const id of ["fill", "fixed"]) expect(flat(parentView(byId(tree.root, id)))).toMatchObject({ flex: 1, alignItems: "center", justifyContent: "center" });
  act(() => tree.unmount());
});

const readDarkTheme = () => { let theme!: ReturnType<typeof useHjmNativeTheme>; const Read = () => { theme = useHjmNativeTheme(); return null; }; act(() => { create(<HjmNativeProvider theme="dark"><Read /></HjmNativeProvider>); }); return theme; };

it("draws code keywords and numbers in the brand colour made for text", () => {
  const theme = readDarkTheme();
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(<HjmNativeProvider theme="dark"><CodeBlock label="Code" code="const gap = 16;" language="ts" tokens={[{ text: "const", tone: "keyword" }, { text: " gap = " }, { text: "16", tone: "number" }, { text: ";" }]} /></HjmNativeProvider>); });
  const { colors } = theme;
  expect(colors.contentBrand).not.toBe(colors.primary);
  const colour = (text: string) => flat(tree.root.findAll(node => node.type === NativeText && node.props.children === text)[0]!).color;
  expect([colour("const"), colour("16")]).toEqual([colors.contentBrand, colors.contentBrand]);
  act(() => tree.unmount());
});

it("shows initials only while the default photo host loads", () => {
  const avatar = (uri: string) => wrap(<Avatar name="Kim Lee" decorative source={{ uri }} />);
  const tree = mount(<Avatar name="Kim Lee" decorative source={{ uri: "a" }} />);
  const waiting = () => tree.root.findAll(node => node.type === View && node.props.testID === "hjm-avatar-loading").length;
  const photo = () => tree.root.findByType(Image);
  expect(waiting()).toBe(1);
  const loadA = photo().props.onLoad;
  act(() => loadA());
  expect(waiting()).toBe(0);
  act(() => tree.update(avatar("a")));
  expect(waiting()).toBe(0);
  act(() => tree.update(avatar("b")));
  expect(waiting()).toBe(1);
  act(() => loadA());
  expect(waiting()).toBe(1);
  act(() => photo().props.onLoad());
  expect(waiting()).toBe(0);
  act(() => tree.unmount());
});

it("paints nothing behind a chat photo, whose transparent parts and margins would show it", () => {
  for (const onPress of [undefined, () => {}]) {
    const tree = mount(<ChatMessage direction="incoming" author="A" timestamp="3:02" media={[{ id: "p", label: "Path", preview: <View />, ...(onPress ? { onPress } : {}) }]}>{null}</ChatMessage>);
    expect(flat(tree.root.findAll(node => (node.type === View || node.type === Pressable) && node.props.accessibilityLabel === "Path")[0]!).backgroundColor).toBeUndefined();
    act(() => tree.unmount());
  }
});

it("keeps the footer's fade through a Suspense that hides the screen for a moment", async () => {
  let arrive!: () => void, waiting = false;
  const arrival = new Promise<void>(resolve => { arrive = () => { waiting = false; resolve(); }; });
  const Late = () => { if (waiting) throw arrival; return null; };
  const ui = () => wrap(<Suspense fallback={null}><ScreenLayout title="Feed" footer={<View />}><View /></ScreenLayout><Late /></Suspense>);
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui()); });
  const below = () => tree.root.findAll(node => node.props.testID === "hjm-screen-footer-fade" && "visible" in node.props)[0]!.props.visible;
  const scroller = tree.root.findAll(node => typeof node.props.onContentSizeChange === "function" && typeof node.props.onLayout === "function")[0]!;
  act(() => { scroller.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 300 } } }); scroller.props.onContentSizeChange(390, 900); });
  expect(below()).toBe(true);
  waiting = true;
  act(() => tree.update(ui()));
  await act(async () => { arrive(); await arrival; });
  expect(below()).toBe(true);
  act(() => tree.unmount());
});

it("drops the loading scroller's answer when the body starts scrolling itself", () => {
  const screen = (loading: boolean) => wrap(<ScreenLayout title="Feed" scroll="content" footer={<View />} state={loading ? { kind: "loading", title: "Loading" } : { kind: "ready" }}><View /></ScreenLayout>);
  const below = (root: ReactTestInstance) => root.findAll(node => node.props.testID === "hjm-screen-footer-fade" && "visible" in node.props)[0]!.props.visible;
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(screen(true)); });
  const scroller = tree.root.findAll(node => typeof node.props.onContentSizeChange === "function" && typeof node.props.onLayout === "function")[0]!;
  act(() => { scroller.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 300 } } }); scroller.props.onContentSizeChange(390, 900); });
  expect(below(tree.root)).toBe(true);
  act(() => tree.update(screen(false)));
  expect(below(tree.root)).toBe(false);
  act(() => tree.unmount());
});

// React Native on a right-to-left device writes `left` as `start`, and an absolute child's `start` follows its parent's direction.
const standsAtPhysicalLeft = (node: ReactTestInstance, device: "ltr" | "rtl") => {
  if (device === "ltr") return true;
  let at: ReactTestInstance | null = parentView(node);
  while (at) { const own = at.props.style === undefined ? undefined : flat(at)?.direction; if (own) return own === "ltr"; at = at.parent; }
  return false;
};
it.each(["ltr", "rtl"] as const)("keeps measured marks at the measured place on a %s device reading right to left", device => {
  const manager = I18nManager as { isRTL: boolean };
  manager.isRTL = device === "rtl";
  const items = [{ id: "a", label: "A" }, { id: "b", label: "B" }];
  const marks: [ReactNode, (root: ReactTestInstance) => ReactTestInstance[]][] = [
    [<Tabs label="t" items={items} defaultValue="b" />, root => root.findAll(node => node.props.testID === "hjm-tabs-mark")],
    [<BottomNavigation descriptor={{ accessibilityLabel: "n", selectedKey: "b", items: items.map(item => ({ ...item, icon: { name: "home" as const } })) }} configuration={{ presentation: "floating", selection: "tile" }} onActivate={() => {}} renderIcon={() => null} />, root => root.findAll(node => node.props.testID === "hjm-bottom-navigation-mark")],
    [<SegmentedControl label="s" items={items.map(({ id, label }) => ({ value: id, label }))} defaultValue="b" />, root => root.findAll(node => node.type === Animated.View && flat(node)?.position === "absolute" && flat(node)?.left !== undefined)],
  ];
  try {
    for (const [ui, find] of marks) {
      const tree = mount(ui, "rtl");
      act(() => tree.root.findAll(node => typeof node.props.onLayout === "function" && (node.type === Pressable || node.props.accessibilityRole === "tab" || node.props.accessibilityRole === "radio"))
        .forEach((node, index) => node.props.onLayout({ nativeEvent: { layout: { x: 100 - 100 * (index % 2), y: 0, width: 100, height: 44 } } })));
      const found = find(tree.root);
      expect(found.length).toBeGreaterThan(0);
      for (const mark of found) expect(standsAtPhysicalLeft(mark, device)).toBe(true);
      act(() => tree.unmount());
    }
    const tree = mount(<Slider label="v" defaultValue={20} min={0} max={100} decrementLabel="-" incrementLabel="+" />, "rtl");
    const placed = tree.root.findAll(node => node.type === View && flat(node)?.position === "absolute" && flat(node)?.left !== undefined);
    expect(placed.length).toBeGreaterThan(0);
    for (const part of placed) expect(standsAtPhysicalLeft(part, device)).toBe(true);
    act(() => tree.unmount());
  } finally { manager.isRTL = false; }
});

it("carries a tab row on to a target that moves under it, and jumps only once it rests", () => {
  const scrollTo = vi.fn();
  const items = ["a", "b", "c", "d"].map(id => ({ id, label: id }));
  const ui = (value: string) => <HjmNativeProvider reducedMotion={false}><Tabs label="t" items={items} value={value} onValueChange={() => {}} /></HjmNativeProvider>;
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui("a"), { createNodeMock: () => ({ scrollTo }) }); });
  const scroll = () => tree.root.findByType(ScrollView).props;
  const lay = (width: number, selected: number) => act(() => tree.root.findAllByType(Pressable).forEach((tab, index) => tab.props.onLayout({ nativeEvent: { layout: { x: index * 100 + (index > selected ? width - 100 : 0), y: 0, width: index === selected ? width : 100, height: 44 } } })));
  act(() => { scroll().onLayout({ nativeEvent: { layout: { width: 200 } } }); scroll().onContentSizeChange(400, 44); });
  lay(100, 0);
  scrollTo.mockClear();
  act(() => tree.update(ui("c")));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 150, animated: true });
  // The heavier selected label widens the tab while the row is on its way.
  lay(120, 2);
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 160, animated: true });
  expect(scrollTo.mock.calls.every(([target]) => target.animated)).toBe(true);
  act(() => scroll().onScroll({ nativeEvent: { contentOffset: { x: 160, y: 0 } } }));
  lay(140, 2);
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 170, animated: false });
  act(() => tree.unmount());
});

it("travels to the left end of a right-to-left row whose first placement sent no scroll event", () => {
  const scrollTo = vi.fn();
  const items = ["a", "b", "c", "d"].map(id => ({ id, label: id }));
  const ui = (value: string) => <HjmNativeProvider direction="rtl" reducedMotion={false}><Tabs label="t" items={items} value={value} onValueChange={() => {}} /></HjmNativeProvider>;
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui("a"), { createNodeMock: () => ({ scrollTo }) }); });
  const scroll = () => tree.root.findByType(ScrollView).props;
  // The first tab stands at the right end, the last at x 0.
  const lay = (last: number) => act(() => tree.root.findAllByType(Pressable).forEach((tab, index) => tab.props.onLayout({ nativeEvent: { layout: { x: index === 3 ? 0 : last + (2 - index) * 100, y: 0, width: index === 3 ? last : 100, height: 44 } } })));
  act(() => { scroll().onLayout({ nativeEvent: { layout: { width: 200 } } }); scroll().onContentSizeChange(400, 44); });
  lay(100);
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 200, animated: false });
  scrollTo.mockClear();
  act(() => tree.update(ui("d")));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true });
  lay(120);
  expect(scrollTo.mock.calls.every(([target]) => target.animated)).toBe(true);
  act(() => tree.unmount());
});

it("leaves a grouped list its own card inside a card, and only a filled one gives it up", () => {
  const frameOf = (appearance: "grouped" | "filled") => {
    const tree = mount(<Card><List label="Rows" appearance={appearance}><ListRow title="A" /></List></Card>);
    const style = flat(tree.root.findAll(node => node.type === View && node.props.accessibilityLabel === "Rows")[0]!);
    act(() => tree.unmount());
    return style;
  };
  expect(frameOf("grouped")).toMatchObject({ backgroundColor: expect.any(String), borderRadius: expect.any(Number), overflow: "hidden" });
  expect(frameOf("filled").backgroundColor).toBeUndefined();
  expect(frameOf("filled").borderRadius).toBeUndefined();
});

it.each(["select", "combobox"] as const)("forgets a %s choice whose sheet was opened again while it closed", async kind => {
  const committed = vi.fn(), items = [{ id: "a", label: "Alpha", textValue: "Alpha" }];
  const shared = { label: "Pick", items, placeholder: "Choose", dismissLabel: "Close" };
  const ui = (open: boolean) => wrap(kind === "select" ? <Select {...shared} open={open} onSelectionAfterDismiss={committed} />
    : <Combobox {...shared} open={open} clearLabel="Clear" emptyMessage="Empty" loadingMessage="Loading" onCommitAfterDismiss={committed} />);
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui(true)); });
  act(() => tree.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === "Alpha")!.props.onPress());
  act(() => tree.update(ui(false)));
  act(() => tree.update(ui(true)));
  act(() => tree.update(ui(false)));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
  act(() => tree.root.findAllByType(Modal)[0]?.props.onDismiss?.());
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
  expect(committed).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

it("opens a combobox from its field after the product closes a sheet reopened during its exit", async () => {
  const onOpenChange = vi.fn();
  const ui = (open: boolean) => wrap(<Combobox label="Pick" items={[{ id: "a", label: "Alpha", textValue: "Alpha" }]} placeholder="Choose" dismissLabel="Close" clearLabel="Clear" emptyMessage="Empty" loadingMessage="Loading" open={open} onOpenChange={onOpenChange} />);
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui(true)); });
  act(() => tree.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === "Alpha")!.props.onPress());
  for (const open of [false, true, false]) act(() => tree.update(ui(open)));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
  act(() => tree.root.findAllByType(Modal)[0]?.props.onDismiss?.());
  // Past the guard that swallows the focus iOS hands back.
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 700)); });
  onOpenChange.mockClear();
  act(() => tree.root.findAllByType(TextInput)[0]!.props.onFocus());
  expect(onOpenChange).toHaveBeenCalledWith(true, "trigger");
  act(() => tree.unmount());
});

const noop = () => {};
// What each context says around the overlay, and what content on a ground of its own must read instead.
const surroundings: readonly (readonly [Context<any>, unknown, unknown])[] = [
  [SurfaceFrameContext, 16, null], [RowFrameEdgesContext, { top: 8, bottom: 8 }, noFrameEdges], [FilledSlotContext, true, false], [AvatarSlotContext, 40, null],
  [InheritedTextColorContext, "#ffffff", undefined], [InheritedTextAlignContext, "center", undefined],
  [ScreenFooterContext, { bottomPadding: 16 }, null], [ScreenBodyInsetContext, 16, 0], [ScreenBodyScrollContext, "screen", null], [ScreenBodyViewportContext, { visibleBottom: 1, content: noop }, null],
  [ScreenHeaderEdgeReporterContext, noop, null], [BottomNavigationInsetContext, 80, 0], [BottomNavigationInsetReporterContext, noop, null],
  [ContentBelowReporterContext, noop, null], [SheetBodyScrollContext, {}, null], [KeyboardAvoidanceContext, true, false], [HiddenPaneContext, true, false],
];
const overlays: Record<string, (probe: ReactNode) => ReactNode> = {
  Dialog: probe => <Dialog open onOpenChange={noop} title="T" closeLabel="Close">{probe}</Dialog>,
  Sheet: probe => <Sheet open onOpenChange={noop} title="T" closeLabel="Close">{probe}</Sheet>,
  ImmersiveOverlay: probe => <ImmersiveOverlay open onOpenChange={noop} label="T" exitLabel="Exit" tools={probe}>{probe}</ImmersiveOverlay>,
  ContextMenu: probe => <ContextMenu open items={[{ id: "a", label: "A", icon: probe }]} onAction={noop} accessibilityLabel="Menu"><Pressable /></ContextMenu>,
};
// What the overlay says to its own body, after its ground: it keeps the body above the keyboard, and a Sheet lends its pull.
const ownWords: Record<string, readonly Context<any>[]> = { Dialog: [KeyboardAvoidanceContext], Sheet: [KeyboardAvoidanceContext, SheetBodyScrollContext] };
const around = (ui: ReactNode) => surroundings.reduceRight<ReactNode>((child, [Target, value]) => <Target.Provider value={value}>{child}</Target.Provider>, ui);
it.each(Object.entries(overlays))("gives %s a ground of its own, not what it was declared in", (name, overlay) => {
  const checked = surroundings.filter(([Target]) => !ownWords[name]?.includes(Target));
  const seen: unknown[][] = [];
  const Probe = () => { seen.push(checked.map(([Target]) => useContext(Target))); return null; };
  const tree = mount(around(overlay(<Probe />)));
  expect(seen.length).toBeGreaterThan(0);
  for (const values of seen) expect(values).toEqual(checked.map(([, , own]) => own));
  act(() => tree.unmount());
});

it.each(["Dialog", "Sheet", "AlertDialog"] as const)("writes a %s opened from a sent bubble in its own ink", kind => {
  const body = <Text>Body</Text>;
  const overlay = kind === "Dialog" ? <Dialog open onOpenChange={noop} title="Title" closeLabel="Close">{body}</Dialog>
    : kind === "Sheet" ? <Sheet open onOpenChange={noop} title="Title" closeLabel="Close">{body}</Sheet>
      : <AlertDialog open onOpenChange={noop} request={{ mode: "alert", title: "Title", description: "Body", confirmLabel: "OK" }} />;
  const ink = (ui: ReactNode) => {
    const tree = mount(ui);
    const color = flat(tree.root.findAll(node => node.type === NativeText && node.props.children === "Body")[0]!).color;
    act(() => tree.unmount());
    return color;
  };
  expect(ink(<ChatMessage direction="outgoing" author="" timestamp="3:02" interactiveContent>{overlay}</ChatMessage>)).toBe(ink(overlay));
});

it("keeps a list's separator where its own row put it while an overlay declared in the item has rows", () => {
  const ui = (open: boolean) => <List label="Rows" separator="indented"><><ListRow title="A" leading={<View />} /><Dialog open={open} onOpenChange={noop} title="T" closeLabel="Close"><ListRow title="Delete" /></Dialog></><ListRow title="B" /></List>;
  const tree = mount(ui(false));
  const start = () => tree.root.findAll(node => typeof node.props.start === "number" && typeof node.props.color === "string")[0]!.props.start;
  const own = start();
  expect(own).toBeGreaterThan(0);
  for (const open of [true, false]) { act(() => tree.update(wrap(ui(open)))); expect(start()).toBe(own); }
  act(() => tree.unmount());
});

it("draws the wheel in all of a fractional frame, which react-native-svg would cut to an integer", () => {
  const tree = mount(<SpinWheel label="Wheel" items={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} resultId={null} spinKey="0" />);
  act(() => tree.root.findAll(node => node.type === View && typeof node.props.onLayout === "function")[0]!.props.onLayout({ nativeEvent: { layout: { width: 252.67, height: 252.67 } } }));
  // The library's own rule (Svg.tsx): a number passes through parseInt, a percentage does not.
  const frame = (size: string | number) => typeof size === "string" && size.endsWith("%") ? 252.67 * Number.parseInt(size, 10) / 100 : Number.parseInt(String(size), 10);
  const drawing = tree.root.findAllByType(Svg)[0]!;
  expect([frame(drawing.props.width), frame(drawing.props.height)]).toEqual([252.67, 252.67]);
  expect(tree.root.findAllByType(Path)[0]!.props.d).toContain("M126.33,126.33L");
  act(() => tree.unmount());
});

it("lets a list in an overlay opened from a sheet refresh and answer its own footer, and still hold the sheet", () => {
  const list = <VirtualList items={["a"]} keyExtractor={item => item} renderItem={() => null} rowHeight={44} height={200} label="Rows" empty={null} onRefresh={noop} refreshLabel="Refresh" />;
  const filling = <ScreenLayout title="T" scroll="content" footer={<View />}><VirtualList items={["a"]} keyExtractor={item => item} renderItem={() => null} rowHeight={44} label="Fill" empty={null} /></ScreenLayout>;
  const inSheet = (body: ReactNode) => <Sheet open onOpenChange={noop} title="S" closeLabel="Close">{body}</Sheet>;
  vi.spyOn(console, "error").mockImplementation(noop);
  expect(() => mount(inSheet(list))).toThrow(/pull to dismiss/);
  vi.mocked(console.error).mockRestore();
  const tree = mount(inSheet(<ImmersiveOverlay open onOpenChange={noop} label="I" exitLabel="Exit">{list}{filling}</ImmersiveOverlay>));
  act(() => tree.root.findByProps({ label: "Fill" }).findAll(node => node.type === View && typeof node.props.onLayout === "function")[0]!.props.onLayout({ nativeEvent: { layout: { height: 300 } } }));
  const lists = tree.root.findAllByType(FlatList);
  expect(lists.map(node => typeof node.props.renderScrollComponent)).toEqual(["function", "function"]);
  expect(typeof lists[1]!.props.onContentSizeChange).toBe("function");
  act(() => tree.unmount());
});

it("dresses the hold menu's preview as the held message, on the ground the preview has", () => {
  const seen = new Map<string, unknown[]>();
  const Probe = ({ id }: { id: string }) => { seen.set(id, [useContext(SurfaceFrameContext), useContext(InheritedTextColorContext), useContext(InheritedTextAlignContext), useContext(RaisedSurfaceContext), useContext(ScreenBodyInsetContext)]); return null; };
  const menu = (previewSurface: boolean) => <ScreenBodyInsetContext.Provider value={16}><RaisedSurfaceContext.Provider value><SurfaceFrameContext.Provider value={16}><InheritedTextColorContext.Provider value="#123456"><InheritedTextAlignContext.Provider value="center">
    <MessageReactions label="React" closeLabel="Close" options={[]} value={null} onValueChange={noop} previewSurface={previewSurface} menuActions={[{ id: "x", label: "X", icon: <Probe id="menu" />, onPress: noop }]}><Probe id="message" /></MessageReactions>
  </InheritedTextAlignContext.Provider></InheritedTextColorContext.Provider></SurfaceFrameContext.Provider></RaisedSurfaceContext.Provider></ScreenBodyInsetContext.Provider>;
  for (const previewSurface of [true, false]) {
    const tree = mount(menu(previewSurface));
    expect(seen.get("message")).toEqual([16, "#123456", "center", true, 16]);
    act(() => tree.root.findAllByType(Pressable)[0]!.props.onLongPress({ nativeEvent: { pageY: 100 } }));
    // The menu's copy renders after the message itself.
    expect(seen.get("message")).toEqual([16, "#123456", "center", !previewSurface, 0]);
    expect(seen.get("menu")).toEqual([null, undefined, undefined, false, 0]);
    act(() => tree.unmount());
  }
});

it("scrolls to a new choice even when a finger kept the row from the same target", () => {
  const scrollTo = vi.fn();
  const items = ["a", "b", "c", "d"].map(id => ({ id, label: id }));
  const ui = (value: string) => <HjmNativeProvider reducedMotion={false}><Tabs label="t" items={items} value={value} onValueChange={() => {}} /></HjmNativeProvider>;
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui("d"), { createNodeMock: () => ({ scrollTo }) }); });
  const scroll = () => tree.root.findByType(ScrollView).props;
  act(() => { scroll().onLayout({ nativeEvent: { layout: { width: 300 } } }); scroll().onContentSizeChange(400, 44); });
  act(() => tree.root.findAllByType(Pressable).forEach((tab, index) => tab.props.onLayout({ nativeEvent: { layout: { x: index * 100, y: 0, width: 100, height: 44 } } })));
  act(() => { scroll().onScroll({ nativeEvent: { contentOffset: { x: 100, y: 0 } } }); scroll().onScrollBeginDrag(); });
  act(() => tree.update(ui("b")));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true });
  scrollTo.mockClear();
  // The finger won and lifted without momentum: no event says the row stopped short.
  act(() => tree.update(ui("a")));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true });
  act(() => tree.unmount());
});

it("keeps the footer's fade through an Activity that hides the screen", () => {
  const ui = (mode: "visible" | "hidden") => wrap(<Activity mode={mode}><ScreenLayout title="Feed" footer={<View />}><View /></ScreenLayout></Activity>);
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui("visible")); });
  const below = () => tree.root.findAll(node => node.props.testID === "hjm-screen-footer-fade" && "visible" in node.props)[0]!.props.visible;
  const scroller = tree.root.findAll(node => typeof node.props.onContentSizeChange === "function" && typeof node.props.onLayout === "function")[0]!;
  act(() => { scroller.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 300 } } }); scroller.props.onContentSizeChange(390, 900); });
  expect(below()).toBe(true);
  act(() => tree.update(ui("hidden")));
  act(() => tree.update(ui("visible")));
  expect(below()).toBe(true);
  act(() => tree.unmount());
});

it("lets the canvas show behind OverviewScreen rows only; every Surface and Card paints its ground", () => {
  const fill = (ui: ReactNode, index = 0) => { const tree = mount(ui); const color = flat(tree.root.findAllByType(Surface)[index]!.findAllByType(View)[0]!).backgroundColor; act(() => tree.unmount()); return color; };
  const overview = (collection: "rows" | "cards", children: ReactNode) => <OverviewScreen title="N" toolbarLabel="T" collection={collection} items={[{ id: "a", children }]} />;
  const bare = <Surface bordered={false}><View /></Surface>;
  expect(fill(overview("rows", <View />))).toBe("transparent");
  for (const [kept, index] of [[bare, 0], [<Card title="A" bordered={false} padding="none" />, 0], [overview("cards", <View />), 0], [overview("rows", bare), 1]] as const) expect(fill(kept, index)).not.toBe("transparent");
});

it.each(["RadioGroup", "SegmentedControl"] as const)("keeps a %s rail where the reader scrolled it, and its chosen option in view when only sizes change", kind => {
  const scrollTo = vi.fn();
  const ui = (value: string, order = "abcdef") => {
    const items = [...order].map(id => ({ value: id, label: id }));
    return wrap(kind === "RadioGroup" ? <RadioGroup accessibilityLabel="P" presentation="chips" overflow="scroll" items={items} value={value} onValueChange={noop} />
      : <SegmentedControl label="P" presentation="pills" overflow="scroll" items={items} value={value} onValueChange={noop} />);
  };
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui("c"), { createNodeMock: () => ({ scrollTo }) }); });
  const rail = () => tree.root.findByType(ScrollView).props;
  const options = () => tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio");
  const layOut = (width: number) => { options().forEach((option, index) => act(() => option.props.onLayout({ nativeEvent: { layout: { x: index * width, y: 0, width: width - 8, height: 44 } } }))); act(() => rail().onContentSizeChange(6 * width, 44)); };
  const scrolled = (x: number) => act(() => rail().onScroll({ nativeEvent: { contentOffset: { x } } }));
  act(() => rail().onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 44 } } }));
  layOut(60);
  expect(scrollTo).not.toHaveBeenCalled();
  // Names grow and push the chosen one out: it was in view, so it is brought back.
  layOut(120);
  const shown = scrollTo.mock.lastCall![0].x as number;
  expect(shown).toBeGreaterThan(0);
  scrolled(shown); scrolled(0); scrollTo.mockClear();
  // The reader moved away: new arrays and new sizes leave the row alone.
  act(() => tree.update(ui("c"))); layOut(121); layOut(122);
  expect(scrollTo).not.toHaveBeenCalled();
  act(() => tree.update(ui("f")));
  expect(scrollTo).toHaveBeenCalledOnce();
  scrolled(scrollTo.mock.lastCall![0].x); scrolled(0); scrollTo.mockClear();
  act(() => tree.update(ui("f", "bacdef")));
  expect(scrollTo).toHaveBeenCalledOnce();
  act(() => tree.unmount());
});

it.each(["RadioGroup", "CheckboxGroup"] as const)("stands the plain options of a horizontal %s further apart than a mark and its own name", kind => {
  const items = ["a", "b"].map(id => ({ id, value: id, label: id }));
  const tree = mount(kind === "RadioGroup" ? <RadioGroup label="Q" orientation="horizontal" presentation="plain" items={items} value={null} /> : <CheckboxGroup label="Q" orientation="horizontal" presentation="plain" items={items} />);
  const row = tree.root.findAllByType(View).map(flat).find(style => style?.flexWrap === "wrap")!;
  expect(row.gap).toBeGreaterThanOrEqual(2 * spacing.sm);
  expect(row.rowGap).toBe(4);
  act(() => tree.unmount());
});

it("keeps what a card holds mounted while its padding changes", () => {
  const born = vi.fn();
  const Held = () => { useState(() => born()); return <TextInput />; };
  for (const activation of [{}, { accessibilityLabel: "A", onActivate: noop }]) {
    born.mockClear();
    const ui = (padding: "none" | "md") => wrap(<Card title="A" padding={padding} {...activation}><Held /></Card>);
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(ui("none")); });
    act(() => tree.update(ui("md")));
    act(() => tree.update(ui("none")));
    expect(born).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  }
});

it("draws a sent message's quote in the page's brand colour when it has no bubble", () => {
  let colors!: ReturnType<typeof useHjmNativeTheme>["colors"];
  const Read = () => { colors = useHjmNativeTheme().colors; return null; };
  const rail = (contentSurface: "bubble" | "none", direction: "incoming" | "outgoing") => {
    const tree = mount(<><Read /><ChatMessage direction={direction} author="A" timestamp="3:02" contentSurface={contentSurface} replyQuote={{ title: "To B", excerpt: "Original" }}>Body</ChatMessage></>);
    const color = flat(tree.root.findAll(node => node.type === View && flat(node)?.width === chatMessageRecipe.quoteRailWidth)[0]!).backgroundColor;
    act(() => tree.unmount());
    return color;
  };
  expect(rail("none", "outgoing")).toBe(colors.contentBrand);
  expect(rail("none", "incoming")).toBe(colors.contentBrand);
  expect(rail("bubble", "outgoing")).toBe(colors.onPrimary);
});

it("answers the footer of a screen inside a sheet, never the one the sheet covers", () => {
  const list = <VirtualList items={["a", "b"]} keyExtractor={item => item} renderItem={() => null} rowHeight={44} label="Fill" empty={null} />;
  const covered = vi.fn();
  const inSheet = (body: ReactNode) => mount(<ContentBelowReporterContext.Provider value={covered}><Sheet open onOpenChange={noop} title="S" closeLabel="Close" scrollable={false}>{body}</Sheet></ContentBelowReporterContext.Provider>);
  const layOut = (tree: ReturnType<typeof create>) => {
    act(() => tree.root.findByProps({ label: "Fill" }).findAll(node => node.type === View && typeof node.props.onLayout === "function")[0]!.props.onLayout({ nativeEvent: { layout: { height: 300 } } }));
    return tree.root.findByType(FlatList).props;
  };
  const tree = inSheet(<ScreenLayout title="T" scroll="content" footer={<View />}>{list}</ScreenLayout>);
  const props = layOut(tree);
  act(() => { props.onLayout({ nativeEvent: { layout: { height: 300 } } }); props.onContentSizeChange(390, 900); });
  expect(tree.root.findAll(node => node.props.testID === "hjm-screen-footer-fade" && "visible" in node.props)[0]!.props.visible).toBe(true);
  act(() => tree.unmount());
  const bare = inSheet(list);
  expect(layOut(bare).onContentSizeChange).toBeUndefined();
  expect(covered).not.toHaveBeenCalled();
  act(() => bare.unmount());
});

it("forgets a choice's target when the finger lifts without momentum, so the next layout brings the tab back", () => {
  const scrollTo = vi.fn();
  const items = ["a", "b", "c", "d"].map(id => ({ id, label: id }));
  const ui = (value: string) => <HjmNativeProvider reducedMotion={false}><Tabs label="t" items={items} value={value} onValueChange={() => {}} /></HjmNativeProvider>;
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(ui("d"), { createNodeMock: () => ({ scrollTo }) }); });
  const scroll = () => tree.root.findByType(ScrollView).props;
  act(() => { scroll().onLayout({ nativeEvent: { layout: { width: 300 } } }); scroll().onContentSizeChange(400, 44); });
  act(() => tree.root.findAllByType(Pressable).forEach((tab, index) => tab.props.onLayout({ nativeEvent: { layout: { x: index * 100, y: 0, width: 100, height: 44 } } })));
  act(() => { scroll().onScroll({ nativeEvent: { contentOffset: { x: 100, y: 0 } } }); scroll().onScrollBeginDrag(); });
  act(() => tree.update(ui("b")));
  act(() => scroll().onScrollEndDrag());
  scrollTo.mockClear();
  act(() => scroll().onContentSizeChange(410, 44));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: false });
  act(() => tree.unmount());
});
