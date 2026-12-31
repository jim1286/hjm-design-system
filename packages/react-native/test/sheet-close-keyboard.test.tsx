import type { ComponentProps } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { driveAnimations } from "./driven-animations.js";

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
const viewport = () => tree!.root.findAllByType(Animated.View).find(node => node.props.testID === "hjm-sheet-viewport")!;
const lift = () => flat(viewport().props.style).paddingBottom;
/** How far the panel is drawn from its place in the layout. */
const shift = () => (flat(viewport().parent!.props.style).transform?.[0].translateY ?? 0) + flat(viewport().props.style).transform[0].translateY.current;
const type = (field: unknown = inside) => act(() => { focused = field; dialog().props.onFocus({}); keyboard.__emit("keyboardDidShow", 260); });
function show(props: Props = {}) {
  tree = undefined;
  act(() => { tree = create(view({ defaultOpen: true, ...props }), { createNodeMock: element => (element.props as { role?: string }).role !== "dialog" ? {} : {
    // Where the layout puts a 400 tall panel at the end of a 600 tall layer.
    measureLayout: (_within: unknown, read: (x: number, y: number, width: number, height: number) => void) => { if (tree) read(0, 200 - lift(), 390, 400); },
  } }); });
  act(() => dialog().props.onLayout({ nativeEvent: { layout: { width: 390, height: 400 } } }));
  // Opening already blurs a field under the overlay (OverlayPresenter); only the close is measured here.
  dismiss.mockClear();
}
const drag = (dy: number) => {
  const zone = tree!.root.findAllByType(View).find(node => typeof node.props.onMoveShouldSetResponder === "function");
  if (zone?.props.onMoveShouldSetResponder({}, { dy, dx: 0 })) act(() => { zone.props.onResponderGrant(); zone.props.onResponderRelease({}, { dy: 0, vy: 0 }); });
};
/** The same finger, one step at a time. `dy` counts from where the sheet took it over, 20 down. */
function hold() {
  const zone = tree!.root.findAllByType(View).find(node => typeof node.props.onMoveShouldSetResponder === "function")!;
  act(() => dialog().props.onTouchStartCapture({}));
  zone.props.onMoveShouldSetResponder({}, { dy: 20, dx: 0 });
  act(() => zone.props.onResponderGrant());
  return {
    move: (dy: number) => zone.props.onResponderMove({}, { dy: dy - 20, vy: 0 }),
    release: (dy: number) => act(() => zone.props.onResponderRelease({}, { dy: dy - 20, vy: 0 })),
    terminate: () => act(() => zone.props.onResponderTerminate({}, { dy: 0, vy: 0 })),
  };
}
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
  show({ open: true }); type();
  const motion = driveAnimations();
  const stood = () => ({ lift: lift(), maxHeight: flat(dialog().props.style).maxHeight, paddingBottom: flat(dialog().props.style).paddingBottom });
  const before = stood();
  act(() => tree!.update(view({ open: false })));
  act(() => keyboard.__emit("keyboardDidHide"));
  expect(stood()).toEqual(before);
  expect(before.lift).toBe(260);
  // Its own height (progress to 0) and the lift, on one duration.
  expect(motion.started).toHaveLength(2);
  expect(new Set(motion.started.map(({ config }) => config.duration)).size).toBe(1);
  expect(shift()).toBe(0);
  motion.advance(1);
  expect(shift()).toBe(260);
  // Reopened on the way out: it stands on the live keyboard again, which has gone, and goes there on the sheet's spring.
  const drawn = shift() - lift();
  motion.started.length = 0;
  act(() => tree!.update(view({ open: true })));
  expect(lift()).toBe(0);
  expect(shift()).toBe(drawn);
  expect(motion.started.length).toBeGreaterThan(0);
  expect(motion.started.every(({ kind }) => kind === "spring")).toBe(true);
  motion.finish();
  expect(shift()).toBe(0);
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

// The sheet is 400 tall, so a quarter of it, 100, is as far as a release has to be to close it.
describe("a drag that goes as far as closes the sheet", () => {
  const stood = () => ({ lift: lift(), maxHeight: flat(dialog().props.style).maxHeight, paddingBottom: flat(dialog().props.style).paddingBottom });

  it("puts the keyboard away before the finger lets go, once", () => {
    show(); type();
    const finger = hold();
    act(() => finger.move(60));
    expect(dismiss).not.toHaveBeenCalled();
    act(() => finger.move(120));
    expect(dismiss).toHaveBeenCalledOnce();
    act(() => finger.move(300));
    finger.release(300);
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it("stays under the finger while that keyboard goes, though its event comes before the next render", () => {
    show(); type();
    const before = stood(), finger = hold();
    act(() => { finger.move(120); keyboard.__emit("keyboardDidHide"); });
    expect(stood()).toEqual(before);
    expect(shift()).toBe(0);
  });

  it.each([["release", 20], ["terminate", 0]] as const)("comes back to a sheet without its keyboard (%s)", (end, dy) => {
    show(); type();
    const motion = driveAnimations(), finger = hold();
    act(() => finger.move(120));
    act(() => keyboard.__emit("keyboardDidHide"));
    act(() => finger.move(20));
    motion.started.length = 0;
    finger[end](dy);
    expect(tree!.root.findAll(node => typeof node.props.onRequestClose === "function")[0]!.props.visible).toBe(true);
    expect(lift()).toBe(0);
    motion.finish();
    expect(shift()).toBe(0);
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it("lets go of the held place when the product refuses the close, or the sheet turns busy under the finger", () => {
    vi.useFakeTimers();
    show({ open: true, onOpenChange: () => {} }); type();
    let finger = hold();
    act(() => finger.move(300));
    act(() => keyboard.__emit("keyboardDidHide"));
    expect(lift()).toBe(260);
    // Refused by the commit that follows the request, with no timer to wait for.
    finger.release(300);
    expect(lift()).toBe(0);
    act(() => { vi.runOnlyPendingTimers(); });
    expect(lift()).toBe(0);
    act(() => tree!.unmount());

    show({ open: true }); type();
    finger = hold();
    act(() => finger.move(120));
    act(() => keyboard.__emit("keyboardDidHide"));
    act(() => tree!.update(view({ open: true, busy: true })));
    expect(lift()).toBe(0);
  });

  it("leaves alone a keyboard it does not own, and one over a sheet that cannot be dragged shut", () => {
    show(); type(); focused = outside;
    const finger = hold();
    act(() => finger.move(300));
    act(() => keyboard.__emit("keyboardDidHide"));
    expect(dismiss).not.toHaveBeenCalled();
    expect(lift()).toBe(0);
  });

  // A Modal window on Android resizes for the keyboard: the layer grows back under the finger instead.
  it("stays under the finger when the window grows back", () => {
    expect(Platform.OS).toBe("android");
    let layer = 600 - 260;
    const place = () => layer - lift() - 300;
    act(() => { tree = create(view({ defaultOpen: true }), { createNodeMock: element => ({
      measureLayout: (_within: unknown, read: (x: number, y: number, width: number, height: number) => void) => { if ((element.props as { role?: string }).role === "dialog") read(0, place(), 390, 300); },
    }) }); });
    const resize = () => act(() => viewport().parent!.parent!.parent!.props.onLayout({ nativeEvent: { layout: { height: layer } } }));
    act(() => { focused = inside; dialog().props.onFocus({}); keyboard.__emit("keyboardDidShow", 260); });
    resize();
    act(() => dialog().props.onLayout({ nativeEvent: { layout: { width: 390, height: 300 } } }));
    expect(lift()).toBe(0);
    const motion = driveAnimations(), top = () => place() + shift(), before = top(), finger = hold();
    act(() => finger.move(120));
    act(() => keyboard.__emit("keyboardDidHide"));
    layer = 600;
    resize();
    expect(top()).toBe(before);
    finger.release(20);
    expect(top()).toBe(before);
    motion.finish();
    expect(top()).toBe(300);
  });
});
