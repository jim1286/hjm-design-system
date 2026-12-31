import { Activity, StrictMode, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import * as native from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthScreenLayout } from "../src/auth-screen.js";
import { RadioGroup } from "../src/inputs.js";
import { SheetScrollView } from "../src/internal/sheet-scroll-view.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ScreenLayout } from "../src/screens.js";
import { ShortcutRail } from "../src/shortcut-rail.js";
import { driveAnimations } from "./driven-animations.js";

// 2026-12-24 review: a part that outlives its scroller went on counting with the last one's offset. A new scroller stands
// at 0 and sends no event about it.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Read = (x: number, y: number, width: number, height: number) => void;
const TOP = 100;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number): void };
const setWindow = (native as unknown as { __setWindowDimensions(next: object): void }).__setWindowDimensions;
let tree: ReactTestRenderer | undefined, focused: unknown = null, offset = 0, room = 300, content = 900, scrolls: number[] = [];
/** Every scroller mounted is another one, at its start. */
const nodeFor = (type: unknown) => {
  if (type !== "ScrollView" && type !== "AnimatedScrollView") return { measureInWindow: (read: Read) => read(0, 0, 390, 600) };
  offset = 0;
  const inner = { measureInWindow: (read: Read) => read(0, TOP - offset, 390, content) };
  return {
    scrollTo: ({ x, y }: { x?: number; y?: number }) => { scrolls.push((x ?? y)!); },
    getInnerViewRef: () => inner,
    getNativeScrollRef: () => null,
    measureInWindow: (read: Read) => read(0, TOP, 390, room),
  };
};
const themed = (ui: ReactElement, reducedMotion = true) => <HjmNativeProvider reducedMotion={reducedMotion}>{ui}</HjmNativeProvider>;
const mount = (ui: ReactElement) => act(() => { tree = create(ui, { createNodeMock: element => nodeFor(element.type) }); });
const update = (ui: ReactElement) => act(() => tree!.update(ui));
const scroller = () => [...tree!.root.findAllByType(ScrollView), ...tree!.root.findAllByType(Animated.ScrollView)][0]!;
const scrollBy = (y: number) => act(() => { offset = y; scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } }); });
const field = (top: number) => ({ measureInWindow: (read: Read) => read(0, TOP + top - offset, 300, 44) });

beforeEach(() => {
  (Platform as { OS: string }).OS = "ios";
  offset = 0; room = 300; content = 900; scrolls = []; focused = null;
  Object.assign(TextInput, { State: { currentlyFocusedInput: () => focused } });
});
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined;
  keyboard.__emit("keyboardDidHide");
  delete (TextInput as unknown as { State?: unknown }).State;
  (Platform as { OS: string }).OS = "android";
  setWindow({ width: 800, height: 600, scale: 2, fontScale: 1 });
  vi.restoreAllMocks();
});

const sheet = (open: boolean, reducedMotion = true) => themed(<Sheet open={open} scrollable title="Note" closeLabel="Close" footer={<Text>Save</Text>}><TextInput /></Sheet>, reducedMotion);
const closeSheet = () => {
  const gone = tree!.root.findAll(node => (node.type as unknown) === "Modal")[0]!.props.onDismiss as (() => void) | undefined;
  update(sheet(false));
  act(() => gone?.());
  expect(tree!.root.findAllByType(Animated.ScrollView)).toHaveLength(0);
};
const turnTo = (height: number) => { setWindow({ width: 500, height, scale: 3, fontScale: 1 }); update(sheet(true)); };

it("leaves a sheet that was closed further down and opened again at its top when the room changes", () => {
  setWindow({ width: 500, height: 402, scale: 3, fontScale: 1 });
  room = 250;
  mount(sheet(true));
  scrollBy(650);
  closeSheet();
  update(sheet(true));
  scrolls = []; room = 700;
  turnTo(874);
  expect(scrolls).toEqual([]);
});

it("does not send a field at the top of a sheet opened again out of sight", () => {
  setWindow({ width: 500, height: 402, scale: 3, fontScale: 1 });
  content = 700;
  mount(sheet(true));
  scrollBy(500);
  closeSheet();
  update(sheet(true));
  focused = field(20);
  act(() => tree!.root.findAll(node => node.type === View && typeof node.props.onFocus === "function")[0]!.props.onFocus());
  scrolls = [];
  turnTo(600);
  expect(scrolls).toEqual([]);
});

const pullsSheet = () => {
  const zone = tree!.root.findAll(node => node.type === View && node.props.onMoveShouldSetResponderCapture && node.props.onTouchStartCapture)[0]!;
  act(() => zone.props.onTouchStartCapture());
  return zone.props.onMoveShouldSetResponderCapture({}, { dx: 0, dy: 40, numberActiveTouches: 1 }) as boolean;
};

it("still knows where the body stands when the sheet is opened again on its way out", () => {
  (Platform as { OS: string }).OS = "android";
  const motion = driveAnimations();
  mount(sheet(true, false));
  motion.finish();
  scrollBy(300);
  update(sheet(false, false));
  update(sheet(true, false));
  motion.finish();
  // The same scroller, 300 down: the pull scrolls it back up.
  expect(pullsSheet()).toBe(false);
});

it("lets a list that took another's place in a sheet be pulled from its own top", () => {
  (Platform as { OS: string }).OS = "android";
  const lists = (id: string) => themed(<Sheet open title="Places" closeLabel="Close"><SheetScrollView key={id} /></Sheet>);
  mount(lists("first"));
  scrollBy(300);
  expect(pullsSheet()).toBe(false);
  update(lists("second"));
  expect(pullsSheet()).toBe(true);
});

const listOf = (id: string) => tree!.root.findAllByType(Animated.ScrollView).find(node => node.props.testID === id)!;
const scrollList = (id: string, y: number) => act(() => listOf(id).props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } }));
/** The view around a list, which hears the finger first. Only Android's also asks for the pull. */
const touchList = (id: string) => {
  const around = tree!.root.findAll(node => node.type === View && node.props.onTouchStartCapture && node.findAllByType(Animated.ScrollView).includes(listOf(id))).at(-1)!;
  act(() => around.props.onTouchStartCapture());
  return around;
};
const pullsFrom = (id: string) => {
  return touchList(id).props.onMoveShouldSetResponderCapture({}, { dx: 0, dy: 40, numberActiveTouches: 1 }) as boolean;
};

// 2026-12-24 review: an effect's cleanup took the list's listener off the sheet's event, and nothing put it back.
it.each(["a hidden Activity", "StrictMode"])("still hears a list in a sheet after %s", way => {
  (Platform as { OS: string }).OS = "android";
  const heard = vi.fn();
  const list = <SheetScrollView testID="list" onScroll={event => heard(event.nativeEvent.contentOffset.y)} />;
  if (way === "StrictMode") mount(<StrictMode>{themed(<Sheet open title="Places" closeLabel="Close">{list}</Sheet>)}</StrictMode>);
  else {
    const ui = (mode: "visible" | "hidden") => themed(<Sheet open title="Places" closeLabel="Close"><Activity mode={mode}>{list}</Activity></Sheet>);
    mount(ui("visible")); update(ui("hidden")); update(ui("visible"));
  }
  scrollList("list", 300);
  expect(heard.mock.calls).toEqual([[300]]);
  expect(pullsFrom("list")).toBe(false);
});

it("keeps the lists a sheet shows together apart", () => {
  (Platform as { OS: string }).OS = "android";
  const heard: string[] = [];
  const list = (id: string) => <SheetScrollView key={id} testID={id} onScroll={event => { heard.push(`${id} ${event.nativeEvent.contentOffset.y}`); }} />;
  mount(themed(<Sheet open title="Places" closeLabel="Close">{list("left")}{list("right")}</Sheet>));
  scrollList("left", 300);
  scrollList("right", 0);
  expect(heard).toEqual(["left 300", "right 0"]);
  expect([pullsFrom("left"), pullsFrom("right")]).toEqual([false, true]);
});

// 2026-12-24 review: the lists had one pull, and the one still gliding shut it under the finger.
it("closes the sheet by the list under the finger while another still glides", () => {
  const onOpenChange = vi.fn();
  const list = (id: string) => <SheetScrollView key={id} testID={id} />;
  mount(themed(<Sheet open title="Places" closeLabel="Close" onOpenChange={onOpenChange}>{list("left")}{list("right")}</Sheet>));
  const tell = (id: string, handler: "onLayout" | "onScroll" | "onScrollBeginDrag" | "onScrollEndDrag", y = 0) =>
    act(() => listOf(id).props[handler]({ nativeEvent: { contentOffset: { x: 0, y }, velocity: { x: 0, y: 0 }, layout: { height: 300 } } }));
  tell("left", "onLayout"); tell("right", "onLayout");
  tell("left", "onScroll", 200);
  touchList("right");
  tell("right", "onScrollBeginDrag");
  tell("right", "onScroll", -10);
  tell("left", "onScroll", 260);
  tell("right", "onScroll", -250);
  // The end of the other list's scroll is not that of the pull.
  tell("left", "onScrollEndDrag", 260);
  expect(onOpenChange).not.toHaveBeenCalled();
  tell("right", "onScrollEndDrag", -250);
  expect(onOpenChange).toHaveBeenCalledOnce();
  expect(onOpenChange.mock.calls[0]![0]).toBe(false);
});

it("does not count a screen's last scroller for its next one", () => {
  const screen = (scroll: "screen" | "content") => themed(<ScreenLayout title="Form" scroll={scroll}><TextInput /></ScreenLayout>);
  mount(screen("screen"));
  scrollBy(500);
  update(screen("content"));
  update(screen("screen"));
  focused = field(200);
  act(() => keyboard.__emit("keyboardDidShow", 300));
  expect(scrolls).toEqual([]);
});

it("does not count the last step's scroller for the next step of a sign-in", () => {
  mount(themed(<AuthScreenLayout hero={<Text>Hello</Text>} main={<TextInput />} />));
  scrollBy(500);
  update(themed(<AuthScreenLayout arrangement="question" hero={<Text>Name?</Text>} main={<TextInput />} actions={<Text>Next</Text>} />));
  focused = field(200);
  act(() => keyboard.__emit("keyboardDidShow", 300));
  expect(scrolls).toEqual([]);
});

const across = { nativeEvent: { contentOffset: { x: 300 }, contentSize: { width: 600 }, layoutMeasurement: { width: 200 } } };
const box = (x: number, width: number) => ({ nativeEvent: { layout: { x, y: 0, width, height: 44 } } });

it("brings a shortcut into view in a row that was emptied while scrolled and filled again", () => {
  const items = [{ id: "a", label: "A" }, { id: "b", label: "B" }];
  const rail = (shown: typeof items) => themed(<ShortcutRail label="Recent" items={shown} onAction={() => {}} />);
  const frames = () => tree!.root.findAllByType(View).filter(node => node.props.onFocus && node.props.onLayout);
  const lay = () => act(() => {
    scroller().props.onLayout(box(0, 200)); scroller().props.onContentSizeChange(600, 44);
    frames().forEach((frame, index) => frame.props.onLayout(box(index * 320, 100)));
  });
  mount(rail(items)); lay();
  act(() => scroller().props.onScroll(across));
  update(rail([])); update(rail(items)); lay();
  scrolls = [];
  act(() => frames()[1]!.props.onFocus());
  expect(scrolls).toEqual([220]);
});

it("brings the chosen option into view in a row that wrapped and scrolls again", () => {
  const items = [{ value: "a", label: "A" }, { value: "b", label: "B" }];
  const group = (overflow: "scroll" | "wrap") => themed(<RadioGroup accessibilityLabel="Day" items={items} value="b" overflow={overflow} indicator="none" />);
  const lay = () => {
    act(() => scroller().props.onLayout(box(0, 200)));
    tree!.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio").forEach((card, index) => act(() => card.props.onLayout(box(index * 320, 100))));
    act(() => scroller().props.onContentSizeChange(600, 44));
  };
  mount(group("scroll")); lay();
  act(() => scroller().props.onScroll(across));
  update(group("wrap")); update(group("scroll"));
  scrolls = [];
  lay();
  expect(scrolls).toHaveLength(1);
  expect(scrolls[0]).toBeGreaterThan(200);
});
