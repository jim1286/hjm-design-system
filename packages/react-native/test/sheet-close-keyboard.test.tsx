import type { ComponentProps } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";

// 2026-12-23 iOS capture: a sheet dragged shut with its keyboard up left the keyboard alone on the screen for 0.3-0.5 s.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number): void };
const inside = {}, outside = {};
let focused: unknown = null, tree: ReactTestRenderer | undefined;
let dismiss: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  Object.assign(TextInput, { State: { currentlyFocusedInput: () => focused } });
  dismiss = vi.spyOn(Keyboard, "dismiss").mockImplementation(() => { focused = null; });
});
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined; focused = null;
  keyboard.__emit("keyboardDidHide");
  delete (TextInput as unknown as { State?: unknown }).State;
  vi.restoreAllMocks(); vi.useRealTimers();
});
type Props = Partial<Pick<ComponentProps<typeof Sheet>, "open" | "defaultOpen" | "onOpenChange" | "dismissPolicy" | "busy" | "showClose">>;
const view = (props: Props) => <HjmNativeProvider reducedMotion={false}><Sheet title="메모" closeLabel="닫기" {...props}><Text>본문</Text></Sheet></HjmNativeProvider>;
const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const dialog = () => tree!.root.findAllByType(Animated.View).find(node => node.props.role === "dialog")!;
const lift = () => flat(tree!.root.findAllByType(Animated.View).find(node => flat(node.props.style).justifyContent !== undefined && flat(node.props.style).paddingBottom !== undefined)!.props.style).paddingBottom;
const type = (field: unknown = inside) => act(() => { focused = field; dialog().props.onFocus({}); keyboard.__emit("keyboardDidShow", 260); });
function show(props: Props = {}) {
  act(() => { tree = create(view({ defaultOpen: true, ...props })); });
  act(() => dialog().props.onLayout({ nativeEvent: { layout: { width: 390, height: 400 } } }));
  // Opening already blurs a field under the overlay (OverlayPresenter); only the close is measured here.
  dismiss.mockClear();
}
const drag = (dy: number) => {
  const zone = tree!.root.findAllByType(View).find(node => typeof node.props.onMoveShouldSetResponder === "function");
  if (zone?.props.onMoveShouldSetResponder({}, { dy, dx: 0 })) act(() => { zone.props.onResponderGrant(); zone.props.onResponderRelease({}, { dy: 0, vy: 0 }); });
};
const outsidePress = () => act(() => tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === "닫기" && flat(node.props.style).position === "absolute")!.props.onPress());
const back = () => act(() => tree!.root.findAll(node => typeof node.props.onRequestClose === "function")[0]!.props.onRequestClose());

it.each([["drag", () => drag(300)], ["backdrop", outsidePress], ["back", back]] as const)("puts its keyboard away as it closes (%s)", (_, close) => {
  show(); type();
  close();
  expect(dismiss).toHaveBeenCalledOnce();
});

it("does the same when the product closes it", () => {
  show({ open: true }); type();
  act(() => tree!.update(view({ open: false })));
  expect(dismiss).toHaveBeenCalledOnce();
});

it("keeps the keyboard when the close is refused or the drag springs back", () => {
  vi.useFakeTimers();
  show(); type(); drag(40);
  act(() => tree!.unmount());
  expect(dismiss).not.toHaveBeenCalled();
  for (const blocked of [{ dismissPolicy: { dismissible: false } }, { busy: true }]) {
    show(blocked); type(); back(); drag(300);
    expect(dismiss).not.toHaveBeenCalled();
    act(() => tree!.unmount());
  }
  // A product that keeps the sheet open to ask about unsaved input.
  const ask = vi.fn();
  show({ open: true, onOpenChange: ask }); type(); drag(300);
  act(() => { vi.runOnlyPendingTimers(); });
  expect(ask).toHaveBeenCalledOnce();
  expect(dismiss).not.toHaveBeenCalled();
});

it("leaves the keyboard of a field outside the sheet alone", () => {
  show({ open: true }); type();
  focused = outside;
  act(() => tree!.update(view({ open: false })));
  expect(dismiss).not.toHaveBeenCalled();
  expect(focused).toBe(outside);
});

it("leaves from where it stood while the keyboard falls, and travels past the keyboard's height", () => {
  const started: { value: Animated.Value; toValue: number; duration?: number }[] = [];
  vi.spyOn(Animated, "timing").mockImplementation(((value: Animated.Value, config: { toValue: number; duration?: number }) => {
    started.push({ value, ...config });
    return { start: () => undefined, stop: () => undefined };
  }) as never);
  show({ open: true }); type();
  const before = { lift: lift(), maxHeight: flat(dialog().props.style).maxHeight, paddingBottom: flat(dialog().props.style).paddingBottom };
  started.length = 0;
  act(() => tree!.update(view({ open: false })));
  act(() => keyboard.__emit("keyboardDidHide"));
  expect({ lift: lift(), maxHeight: flat(dialog().props.style).maxHeight, paddingBottom: flat(dialog().props.style).paddingBottom }).toEqual(before);
  expect(before.lift).toBe(260);
  // Its own height (progress to 0) and the lift, on one duration.
  expect(started.map(item => item.toValue).sort((a, b) => a - b)).toEqual([0, 260]);
  expect(new Set(started.map(item => item.duration)).size).toBe(1);
  // Reopened on the way out: it stands on the live keyboard again, which has gone.
  act(() => tree!.update(view({ open: true })));
  expect(lift()).toBe(0);
  expect((started.find(item => item.toValue === 260)!.value as unknown as { current: number }).current).toBe(0);
});

it("puts the keyboard away before the panel starts to leave, whichever way it closes", () => {
  const order: string[] = [];
  dismiss.mockImplementation(() => { focused = null; order.push("keyboard"); });
  vi.spyOn(Animated, "timing").mockImplementation(((_value: unknown, config: { toValue: number }) => {
    if (config.toValue === 0) order.push("exit");
    return { start: () => undefined, stop: () => undefined };
  }) as never);
  const cross = () => act(() => tree!.root.findAllByType(Pressable).filter(node => node.props.accessibilityLabel === "닫기").at(-1)!.props.onPress());
  const ways: [string, Props & { showClose?: boolean }, () => void][] = [
    ["drag", {}, () => drag(300)],
    ["backdrop", {}, outsidePress],
    ["back", {}, back],
    ["close button", { showClose: true }, cross],
    // A footer button closes through the product's own state.
    ["product", { open: true }, () => act(() => tree!.update(view({ open: false })))],
  ];
  for (const [name, props, close] of ways) {
    show(props); type(); order.length = 0;
    close();
    expect(order.slice(0, 2), name).toEqual(["keyboard", "exit"]);
    act(() => tree!.unmount());
  }
});
