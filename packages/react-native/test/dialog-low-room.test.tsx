import { useEffect, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput } from "react-native";
import * as native from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { spacing } from "@hjmds/design-contracts/foundations";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { setInputVisibilityFrame } from "../src/internal/field-visibility.js";
import { driveAnimations } from "./driven-animations.js";

// 2026-12-24 iPhone on its side: the keyboard left the card 146pt, the title and the actions took them all, and the field
// being written in had no height. Yoga does not run here: `heights` is what it makes of the frame's styles (checked against
// React Native's own Yoga for a 900 and a 72 tall body).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const WINDOW = 402, KEYBOARD = 224, PADDING = 24, GAP = 16, TITLE = 32, ACTIONS = 44, LABEL = 28;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number, frame?: object): void };
const setWindow = (native as unknown as { __setWindowDimensions(next: object): void }).__setWindowDimensions;
let tree: ReactTestRenderer | undefined, focused: unknown = null, bodyHeight = 72, title = TITLE, offset = 0;
let motion: ReturnType<typeof driveAnimations>;
const scrollTo = vi.fn((to: { y: number }) => { offset = to.y; });

const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const host = (id: string) => tree!.root.findAll(node => typeof node.type === "string" && node.props.testID === id)[0]!;
const scroller = () => tree!.root.findAllByType(ScrollView).find(node => node.props.testID === "hjm-dialog-scroll")!;
/** The title and the actions scroll with the body. */
const whole = () => flat(host("hjm-dialog-frame").props.style).padding === 0;
const heights = () => {
  const { paddingTop = 0, paddingBottom = 0 } = flat(host("hjm-dialog-viewport").props.style);
  const room = WINDOW - paddingTop - paddingBottom;
  const lead = PADDING + (title ? title + GAP : 0), fixed = lead + GAP + ACTIONS + PADDING;
  const card = Math.min(room, fixed + bodyHeight);
  return whole()
    ? { card, top: 0, shown: card, content: fixed + bodyHeight, lead }
    : { card, top: lead, shown: Math.max(0, card - fixed), content: bodyHeight, lead: 0 };
};
/** Where the body's first line is seen, from the card's top. */
const bodyTop = () => heights().top + heights().lead - offset;
const place = (read: () => readonly [y: number, height: number]) => ({
  measureLayout: (_in: unknown, done: (x: number, y: number, w: number, h: number) => void) => { if (tree) done(0, read()[0], 420, read()[1]); },
  measureInWindow: (done: (x: number, y: number, w: number, h: number) => void) => done(0, spacing.md + read()[0], 420, read()[1]),
});
const show = (ui: ReactElement) => {
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}>{ui}</HjmNativeProvider>, { createNodeMock: element => {
    const { testID, role } = element.props as Record<string, any>;
    if (role === "dialog" || role === "alertdialog" || testID === "hjm-dialog-frame") return place(() => [0, heights().card]);
    if (testID === "hjm-dialog-scroll") {
      const content = place(() => [heights().top - offset, heights().content]);
      return { ...place(() => [heights().top, heights().shown]), scrollTo, getInnerViewRef: () => content };
    }
    if (testID === "hjm-dialog-body") return place(() => [heights().lead, bodyHeight]);
    return {};
  } }); });
  motion.finish();
  act(() => scroller().props.onLayout({}));
  scrollTo.mockClear();
};
/** The offset as the platform reports it. */
const scrolled = (y = offset) => act(() => { offset = y; scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } }); });
/** A labelled field `at` this far down the body takes the focus. */
const focusField = (at = 0) => {
  const input = place(() => [bodyTop() + at + LABEL, 72 - LABEL]);
  setInputVisibilityFrame(input, { current: place(() => [bodyTop() + at, 72]) as never });
  focused = input;
  act(() => scroller().props.onFocus({}));
};
let mounts = 0;
function Field() { useEffect(() => { mounts += 1; }, []); return <TextInput />; }
const field = <Dialog open title="Name" closeLabel="Close" primaryAction={{ label: "Save", onPress() {} }} secondaryAction={{ label: "Cancel", onPress() {} }}><Field /></Dialog>;
const fall = () => act(() => { keyboard.__emit("keyboardWillHide"); });
const rise = (height = KEYBOARD) => act(() => keyboard.__emit("keyboardWillChangeFrame", height, { screenY: WINDOW - height }));

beforeEach(() => {
  (Platform as { OS: string }).OS = "ios";
  setWindow({ width: 874, height: WINDOW, scale: 3, fontScale: 1 });
  Object.assign(TextInput, { State: { currentlyFocusedInput: () => focused } });
  motion = driveAnimations();
  bodyHeight = 72; title = TITLE; mounts = 0; offset = 0;
});
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined; focused = null;
  keyboard.__emit("keyboardDidHide");
  delete (TextInput as unknown as { State?: unknown }).State;
  (Platform as { OS: string }).OS = "android";
  setWindow({ width: 800, height: 600, scale: 2, fontScale: 1 });
  vi.restoreAllMocks();
});

it("scrolls the whole card, actions included, when the keyboard leaves its body no height, and goes back", () => {
  show(field);
  expect(whole()).toBe(false);
  const card = heights().card;
  rise();
  // Decided in the commit in which the rise starts, while there is room for everything and the card looks the same.
  expect(whole()).toBe(true);
  expect(heights().card).toBe(card);
  motion.finish();
  expect(heights()).toMatchObject({ card: WINDOW - KEYBOARD - 2 * spacing.md, content: 228 });
  expect(whole()).toBe(true);
  expect(scroller().findAllByType(Pressable).filter(node => ["Save", "Cancel", "Close"].includes(node.props.accessibilityLabel))).toHaveLength(3);
  fall();
  motion.finish();
  expect(whole()).toBe(false);
  // The field was never mounted anew: it would have lost its focus.
  expect(mounts).toBe(1);
});

it("gives a labelled field one scroll, to where the whole card shows it, whichever of focus and keyboard comes first", () => {
  for (const steps of [[() => rise(), () => focusField()], [() => focusField(), () => rise()]]) {
    offset = 0;
    show(field);
    steps[0]!();
    scrollTo.mockClear();
    steps[1]!();
    // Field 72...144 of the content, 146 of the card left: 16 above it. The body alone would have gone to 98.
    expect(scrollTo.mock.calls.map(([to]) => to).filter(to => to.y !== 0)).toEqual([{ y: 56, animated: true }]);
    scrolled();
    motion.finish();
    expect(offset).toBe(56);
    act(() => tree!.unmount()); tree = undefined; focused = null;
    keyboard.__emit("keyboardDidHide");
  }
});

it("keeps what is read of a long body in place when the title and the actions join it and when they leave", () => {
  bodyHeight = 900;
  show(field);
  scrolled(300);
  const before = bodyTop();
  rise();
  scrolled();
  expect([whole(), bodyTop()]).toEqual([true, before]);
  motion.finish();
  expect(bodyTop()).toBe(before);
  fall();
  scrolled();
  motion.finish();
  expect([whole(), bodyTop()]).toEqual([false, before]);
});

it("moves a field just as far as the returning title would hide it", () => {
  bodyHeight = 900;
  show(field);
  scrolled(300);
  focusField(330);
  rise();
  scrolled();
  motion.finish();
  expect(offset).toBe(386);
  fall();
  // 16 below the title.
  expect(offset).toBe(314);
});

it("keeps the title and the actions in place while the body has room to scroll in", () => {
  bodyHeight = 900;
  show(field);
  expect(whole()).toBe(false);
  expect(heights().shown).toBe(WINDOW - 2 * spacing.md - 2 * PADDING - TITLE - 2 * GAP - ACTIONS);
  rise(100);
  motion.finish();
  expect(heights().shown).toBeGreaterThanOrEqual(88);
  expect(whole()).toBe(false);
});

it("does the same for a question whose copy is long", () => {
  bodyHeight = 400; title = 0;
  show(<AlertDialog open request={{ mode: "confirm", title: "Leave?", description: "Long copy.", confirmLabel: "Leave", cancelLabel: "Stay" }} />);
  expect(whole()).toBe(false);
  rise();
  motion.finish();
  expect(whole()).toBe(true);
});
