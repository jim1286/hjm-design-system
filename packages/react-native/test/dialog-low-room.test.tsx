import { useEffect, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput } from "react-native";
import * as native from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { spacing } from "@hjmds/design-contracts/foundations";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { driveAnimations } from "./driven-animations.js";

// 2026-12-24 iPhone on its side: the keyboard left the card 146pt, the title and the actions took them all, and the field
// being written in had no height. Yoga does not run here: `heights` is what it makes of the frame's styles (checked against
// React Native's own Yoga for a 900 and a 72 tall body).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const WINDOW = 402, KEYBOARD = 224, PADDING = 24, GAP = 16, TITLE = 32, ACTIONS = 44;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number, frame?: object): void };
const setWindow = (native as unknown as { __setWindowDimensions(next: object): void }).__setWindowDimensions;
let tree: ReactTestRenderer | undefined, focused: unknown = null, bodyHeight = 72, title = TITLE;
let motion: ReturnType<typeof driveAnimations>;
const outerScroll = vi.fn(), innerScroll = vi.fn();

const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const host = (id: string) => tree!.root.findAll(node => typeof node.type === "string" && node.props.testID === id)[0]!;
const outer = () => tree!.root.findAllByType(ScrollView).find(node => node.props.testID === "hjm-dialog-scroll")!;
const inner = () => tree!.root.findAllByType(ScrollView).find(node => node.props.testID === "hjm-dialog-body")!;
const whole = () => outer().props.scrollEnabled as boolean;
const heights = () => {
  const { paddingTop = 0, paddingBottom = 0 } = flat(host("hjm-dialog-viewport").props.style);
  const room = WINDOW - paddingTop - paddingBottom;
  const fixed = 2 * PADDING + (title ? title + GAP : 0) + GAP + ACTIONS;
  const card = Math.min(room, fixed + bodyHeight);
  return flat(outer().props.contentContainerStyle).flexShrink === 0
    ? { card, content: fixed + bodyHeight, body: bodyHeight }
    : { card, content: card, body: Math.max(0, card - fixed) };
};
const place = (read: () => number) => ({ measureLayout: (_in: unknown, done: (x: number, y: number, w: number, h: number) => void) => { if (tree) done(0, 0, 420, read()); } });
const show = (ui: ReactElement) => {
  act(() => { tree = create(<HjmNativeProvider>{ui}</HjmNativeProvider>, { createNodeMock: element => {
    const { testID, role } = element.props as Record<string, any>;
    if (role === "dialog" || role === "alertdialog") return place(() => heights().card);
    if (testID === "hjm-dialog-scroll") return { ...place(() => heights().card), scrollTo: outerScroll,
      measureInWindow: (read: (...frame: number[]) => void) => read(0, spacing.md, 420, heights().card),
      getInnerViewRef: () => ({ ...place(() => heights().content), measureInWindow: (read: (...frame: number[]) => void) => read(0, spacing.md, 420, heights().content) }) };
    if (testID === "hjm-dialog-body") return { ...place(() => heights().body), scrollTo: innerScroll,
      measureInWindow: (read: (...frame: number[]) => void) => read(0, spacing.md + PADDING + TITLE + GAP, 372, heights().body),
      getInnerViewRef: () => ({ ...place(() => bodyHeight), measureInWindow: (read: (...frame: number[]) => void) => read(0, spacing.md + PADDING + TITLE + GAP, 372, bodyHeight) }) };
    return {};
  } }); });
  motion.finish();
  outerScroll.mockClear(); innerScroll.mockClear();
};
let mounts = 0;
function Field() { useEffect(() => { mounts += 1; }, []); return <TextInput />; }
const field = <Dialog open title="Name" closeLabel="Close" primaryAction={{ label: "Save", onPress() {} }} secondaryAction={{ label: "Cancel", onPress() {} }}><Field /></Dialog>;
const rise = (height = KEYBOARD) => act(() => keyboard.__emit("keyboardWillChangeFrame", height, { screenY: WINDOW - height }));

beforeEach(() => {
  (Platform as { OS: string }).OS = "ios";
  setWindow({ width: 874, height: WINDOW, scale: 3, fontScale: 1 });
  Object.assign(TextInput, { State: { currentlyFocusedInput: () => focused } });
  motion = driveAnimations();
  bodyHeight = 72; title = TITLE; mounts = 0;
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
  expect([whole(), inner().props.scrollEnabled]).toEqual([false, true]);
  const card = heights().card;
  rise();
  // Decided as the rise starts, while there is room for everything and the card looks the same either way.
  expect([whole(), inner().props.scrollEnabled]).toEqual([true, false]);
  expect(heights().card).toBe(card);
  motion.finish();
  expect(heights()).toEqual({ card: WINDOW - KEYBOARD - 2 * spacing.md, content: 228, body: 72 });
  expect(whole()).toBe(true);
  expect(outer().findAllByType(Pressable).filter(node => ["Save", "Cancel", "Close"].includes(node.props.accessibilityLabel))).toHaveLength(3);
  act(() => { keyboard.__emit("keyboardWillHide"); });
  motion.finish();
  expect([whole(), inner().props.scrollEnabled]).toEqual([false, true]);
  expect(outerScroll).toHaveBeenLastCalledWith({ y: 0, animated: true });
  // The field was never mounted anew: it would have lost its focus.
  expect(mounts).toBe(1);
});

it("brings the focused field up along with the keyboard", () => {
  show(field);
  focused = { measureInWindow: (read: (...frame: number[]) => void) => read(0, spacing.md + PADDING + TITLE + GAP, 372, 72) };
  act(() => outer().props.onFocus({}));
  outerScroll.mockClear();
  rise();
  // Field 72...144 of the content, 146 left of the card: at least 16 below it, and what follows it as far as 16 above it.
  expect(outerScroll).toHaveBeenLastCalledWith({ y: 56, animated: true });
});

it("keeps the title and the actions in place while the body has room to scroll in", () => {
  bodyHeight = 900;
  show(field);
  expect([whole(), inner().props.scrollEnabled]).toEqual([false, true]);
  expect(heights().body).toBe(WINDOW - 2 * spacing.md - 2 * PADDING - TITLE - 2 * GAP - ACTIONS);
  rise(100);
  motion.finish();
  expect(heights().body).toBeGreaterThanOrEqual(88);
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
