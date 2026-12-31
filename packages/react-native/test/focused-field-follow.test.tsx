import type { ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AuthScreenLayout } from "../src/auth-screen.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ScreenLayout } from "../src/screens.js";

// 2026-12-23 Spint 한마디: the preview above the field grew with each line typed and pushed the field under the footer.
// Yoga and the scroller do not run here: `field` is the field's place in the content, and a scroll arrives as the
// events a device sends.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Read = (x: number, y: number, width: number, height: number) => void;
const TOP = 100;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number): void };
const originalState = Object.getOwnPropertyDescriptor(TextInput, "State");
let tree: ReactTestRenderer | undefined;
let offset = 0, room = 0, content = 0, arrives = true;
let field = { top: 0, height: 0 };
let focused: unknown = null;
let scrolls: number[] = [];

beforeEach(() => {
  (Platform as { OS: string }).OS = "ios";
  offset = 0; room = 300; content = 900; arrives = true; field = { top: 200, height: 80 }; focused = null; scrolls = [];
  Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => focused } });
});
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined;
  keyboard.__emit("keyboardDidHide");
  if (originalState) Object.defineProperty(TextInput, "State", originalState); else Reflect.deleteProperty(TextInput, "State");
  (Platform as { OS: string }).OS = "android";
});

const input = { measureInWindow: (read: Read) => read(0, TOP + field.top - offset, 300, field.height) };
const scroller = () => [...tree!.root.findAllByType(ScrollView), ...tree!.root.findAllByType(Animated.ScrollView)][0]!;
const scrollBy = (y: number) => act(() => { offset = y; scroller().props.onScroll({ nativeEvent: { contentOffset: { y } } }); });
const contentChanged = () => act(() => scroller().props.onContentSizeChange(390, content));
const view = {
  scrollTo: ({ y }: { y: number }) => { scrolls.push(y); if (arrives) { offset = y; scroller().props.onScroll({ nativeEvent: { contentOffset: { y } } }); } },
  getInnerViewRef: () => ({ measureInWindow: (read: Read) => read(0, TOP - offset, 390, content) }),
  getNativeScrollRef: () => view,
  measureInWindow: (read: Read) => read(0, TOP, 390, room),
};
const mount = (ui: ReactElement) => act(() => { tree = create(<HjmNativeProvider reducedMotion>{ui}</HjmNativeProvider>, {
  createNodeMock: element => (element.type as unknown) === "ScrollView" || (element.type as unknown) === "AnimatedScrollView" ? view
    : element.type === "TextInput" ? input : { measureInWindow: (read: Read) => read(0, 0, 390, 600) },
}); });
const screens = {
  ScreenLayout: () => <ScreenLayout title="Form" footer={<Text>Save</Text>}><TextInput /></ScreenLayout>,
  "question AuthScreenLayout": () => <AuthScreenLayout arrangement="question" hero={<Text>Name?</Text>} main={<TextInput />} actions={<Text>Next</Text>} />,
  Sheet: () => <Sheet open scrollable title="Note" closeLabel="Close" footer={<Text>Save</Text>}><TextInput /></Sheet>,
};
const focus = (name: string) => act(() => {
  focused = input;
  if (name === "Sheet") tree!.root.findAll(node => node.type === View && typeof node.props.onFocus === "function")[0]!.props.onFocus();
  else scroller().props.onFocus({});
});

describe.each(Object.keys(screens) as (keyof typeof screens)[])("%s", name => {
  const open = () => {
    mount(screens[name]());
    focus(name);
    act(() => keyboard.__emit("keyboardDidShow", 300));
    scrolls = [];
    // Its end stands 16 above the room's.
    field = { top: offset + room - 96, height: 80 };
    contentChanged();
    scrolls = [];
  };

  it("keeps the field in view when what stands above it grows", () => {
    open();
    const from = offset;
    field = { ...field, top: field.top + 38 };
    contentChanged();
    expect(scrolls).toEqual([from + 38]);
    contentChanged();
    expect(scrolls).toHaveLength(1);
  });

  it("leaves a reader who scrolled the field away where they are", () => {
    open();
    const at = offset;
    scrollBy(at + 250);
    field = { ...field, top: field.top + 38 };
    contentChanged();
    expect(scrolls).toEqual([]);
    // Back at the field, it is followed again.
    scrollBy(field.top - 100);
    field = { ...field, top: field.top + 200 };
    contentChanged();
    expect(scrolls).toHaveLength(1);
  });

  it("does not move for a change that leaves the field in place", () => {
    open();
    scrollBy(offset + 20);
    content += 400;
    contentChanged();
    expect(scrolls).toEqual([]);
  });

  it("scrolls once for a line that grows both the field and what stands above it, also while a scroll is under way", () => {
    open();
    const from = offset;
    arrives = false;
    field = { top: field.top + 20, height: 100 };
    contentChanged();
    contentChanged();
    // A Sheet also makes room for a next field, taken to be as tall as this one.
    const line = name === "Sheet" ? 60 : 40;
    expect(scrolls).toEqual([from + line]);
    field = { ...field, top: field.top + 20 };
    contentChanged();
    // Another place than the one on the way there: that scroll is ended first, by a line's step aside, an animated start
    // and the place itself (`halt`). All in one go, and never by the same line twice.
    const to = from + line + 20;
    expect(scrolls).toEqual([from + line, to - StyleSheet.hairlineWidth, to, to]);
  });

  it("keeps the end of a field taller than the room, line after line", () => {
    open();
    field = { ...field, height: 400 };
    contentChanged();
    field = { ...field, height: 424 };
    contentChanged();
    expect(scrolls).toHaveLength(2);
    expect(scrolls[1]! - scrolls[0]!).toBe(24);
    expect(field.top + field.height - offset).toBe(room - 16);
  });

  it("follows when the footer takes more of the screen", () => {
    open();
    const from = offset;
    room -= 40;
    act(() => scroller().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: room } } }));
    expect(scrolls).toEqual([from + 40]);
  });
});

describe.each(["ScreenLayout", "question AuthScreenLayout"] as const)("%s", name => {
  // On the first focus of a freshly started app the keyboard's events can all come before the focus event is handled.
  it("shows a field whose focus is reported after the keyboard already stands", () => {
    field = { top: 400, height: 80 };
    mount(screens[name]());
    act(() => { keyboard.__emit("keyboardWillChangeFrame", 300); keyboard.__emit("keyboardDidShow", 300); });
    expect(scrolls).toEqual([]);
    focus(name);
    expect(scrolls).toEqual([196]);
  });
  it("does not move for a field that is focused without a keyboard", () => {
    mount(screens[name]());
    focus(name);
    field = { ...field, top: 600 };
    contentChanged();
    expect(scrolls).toEqual([]);
  });
});

it("a centred AuthScreenLayout leaves the first reveal to iOS and follows from there", () => {
  mount(<AuthScreenLayout hero={<Text>Hello</Text>} main={<TextInput />} />);
  room = 600; field = { top: 150, height: 80 };
  act(() => keyboard.__emit("keyboardWillChangeFrame", 300));
  focus("centered");
  act(() => keyboard.__emit("keyboardDidShow", 300));
  expect(scrolls).toEqual([]);
  field = { top: 250, height: 80 };
  contentChanged();
  // 330 has to end 16 above what the keyboard leaves of the room.
  expect(scrolls).toHaveLength(1);
  expect(field.top + field.height - offset).toBeLessThan(300);
});
