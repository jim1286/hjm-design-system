import type { ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, Platform, View } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";

// 2026-12-16 Utilverse QA: with the number pad docked to a Sheet, dragging the body down to put the keyboard away
// started closing the sheet. A body touch that starts while the keyboard is docked now dismisses the keyboard only;
// the next touch moves the sheet as before, and the handle keeps moving the sheet throughout.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number): void };
let renderer: ReactTestRenderer | undefined;
const onOpenChange = vi.fn();
let dismiss: ReturnType<typeof vi.spyOn>;
beforeEach(() => { onOpenChange.mockClear(); });
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  keyboard.__emit("keyboardDidHide");
  Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
  vi.restoreAllMocks();
});
function render(scrollable: boolean, os: "ios" | "android" = "android") {
  Object.defineProperty(Platform, "OS", { configurable: true, value: os });
  const node: ReactNode = <HjmNativeProvider reducedMotion>
    <Sheet open title="더치페이" closeLabel="닫기" onOpenChange={onOpenChange} scrollable={scrollable} footer={<Text>저장</Text>}>
      <Text>입력 본문</Text>
    </Sheet>
  </HjmNativeProvider>;
  act(() => { renderer = create(node); });
  act(() => dialog().props.onLayout({ nativeEvent: { layout: { height: 600 } } }));
  // Opening the sheet dismisses a keyboard under it (OverlayPresenter); count only what the drags do.
  dismiss = vi.spyOn(Keyboard, "dismiss");
}
function dialog() {
  return renderer!.root.findAllByType(Animated.View).find((node) => node.props.role === "dialog")!;
}
const zones = () => renderer!.root.findAllByType(View).filter((view) => typeof view.props.onMoveShouldSetResponder === "function");
const bodyZone = () => zones().find((view) => view.findAllByType(Text).some((node) => node.props.children === "입력 본문"))!;
const handleZone = () => zones().find((view) => view !== bodyZone())!;
const scrollCapture = () => renderer!.root.findAllByType(View).find((view) => typeof view.props.onMoveShouldSetResponderCapture === "function")!;
const scroll = () => renderer!.root.findByType(Animated.ScrollView);
const down = { dy: 30, dx: 0 };
function touch(...inner: ReactTestInstance[]) {
  act(() => {
    dialog().props.onTouchStartCapture();
    for (const node of inner) node.props.onTouchStartCapture?.();
  });
}
const scrollEvent = (y: number, velocity = 0) => ({ nativeEvent: { contentOffset: { y }, velocity: { y: velocity } } });

describe("Sheet with a docked keyboard", () => {
  it("lets a plain body's first downward drag dismiss the keyboard, and the next drag move the sheet", () => {
    render(false);
    act(() => keyboard.__emit("keyboardDidShow", 260));
    touch();
    expect(bodyZone().props.onMoveShouldSetResponder({}, down)).toBe(false);
    expect(bodyZone().props.onMoveShouldSetResponder({}, { dy: 60, dx: 0 })).toBe(false);
    expect(dismiss).toHaveBeenCalledTimes(1);
    // The keyboard goes while the same finger is still down: that drag still never becomes a sheet drag.
    act(() => keyboard.__emit("keyboardDidHide"));
    expect(bodyZone().props.onMoveShouldSetResponder({}, { dy: 90, dx: 0 })).toBe(false);
    touch();
    expect(bodyZone().props.onMoveShouldSetResponder({}, down)).toBe(true);
    act(() => bodyZone().props.onResponderRelease({}, { dy: 300, vy: 0.1 }));
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "swipe" });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it("keeps the handle as the sheet's grip while the keyboard is docked", () => {
    render(false);
    act(() => keyboard.__emit("keyboardDidShow", 260));
    touch();
    expect(handleZone().props.onMoveShouldSetResponder({}, down)).toBe(true);
    expect(dismiss).not.toHaveBeenCalled();
  });

  it("dismisses the keyboard instead of taking an Android scrollable body's pull from the top", () => {
    render(true);
    act(() => keyboard.__emit("keyboardDidShow", 260));
    touch(scrollCapture());
    expect(scrollCapture().props.onMoveShouldSetResponderCapture({}, down)).toBe(false);
    expect(dismiss).toHaveBeenCalledTimes(1);
    act(() => keyboard.__emit("keyboardDidHide"));
    touch(scrollCapture());
    expect(scrollCapture().props.onMoveShouldSetResponderCapture({}, down)).toBe(true);
  });

  it("opens no iOS pull gate for a keyboard touch: the overscroll dismisses the keyboard and the sheet stays", () => {
    render(true, "ios");
    act(() => scroll().props.onLayout({ nativeEvent: { layout: { height: 500 } } }));
    act(() => keyboard.__emit("keyboardWillChangeFrame", 260));
    touch(scroll());
    act(() => scroll().props.onScrollBeginDrag(scrollEvent(0)));
    // An upward drag scrolls the content and keeps the keyboard.
    act(() => scroll().props.onScroll(scrollEvent(40)));
    expect(dismiss).not.toHaveBeenCalled();
    act(() => scroll().props.onScroll(scrollEvent(0)));
    act(() => scroll().props.onScroll(scrollEvent(-12)));
    expect(dismiss).toHaveBeenCalledTimes(1);
    act(() => scroll().props.onScroll(scrollEvent(-60)));
    act(() => scroll().props.onScrollEndDrag(scrollEvent(-90, -3)));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(dismiss).toHaveBeenCalledTimes(1);
    // Keyboard gone: the next pull from the top closes the sheet as before.
    act(() => keyboard.__emit("keyboardWillHide"));
    act(() => scroll().props.onScroll(scrollEvent(0)));
    touch(scroll());
    act(() => scroll().props.onScrollBeginDrag(scrollEvent(0)));
    act(() => scroll().props.onScrollEndDrag(scrollEvent(-90, -0.1)));
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "swipe" });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  // 2026-12-16 Utilverse QA (맛집 기록장): pushing the body up to reach a lower field put the keyboard away. The Sheet's
  // own wiring never did; a screen ScrollView the Sheet is a React child of took the scroll and blurred on release.
  it("keeps the keyboard for an upward push on every body", () => {
    const up = { dy: -30, dx: 0 };
    render(false);
    act(() => keyboard.__emit("keyboardDidShow", 260));
    touch();
    expect(bodyZone().props.onMoveShouldSetResponder({}, up)).toBe(false);
    expect(dismiss).not.toHaveBeenCalled();
    act(() => renderer?.unmount());
    render(true);
    dismiss.mockClear();
    act(() => keyboard.__emit("keyboardDidShow", 260));
    touch(scrollCapture());
    expect(scrollCapture().props.onMoveShouldSetResponderCapture({}, up)).toBe(false);
    expect(dismiss).not.toHaveBeenCalled();
    act(() => renderer?.unmount());
    render(true, "ios");
    dismiss.mockClear();
    act(() => keyboard.__emit("keyboardWillChangeFrame", 260));
    touch(scroll());
    act(() => scroll().props.onScrollBeginDrag(scrollEvent(0)));
    act(() => scroll().props.onScroll(scrollEvent(80)));
    act(() => scroll().props.onScrollEndDrag(scrollEvent(160, 2)));
    expect(dismiss).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("does not let a screen scroller under the sheet take the body's scroll", () => {
    Object.defineProperty(Platform, "OS", { configurable: true, value: "ios" });
    // Stands in for the screen's body ScrollView, which asks for every scroll under it while a finger is down.
    const screenScroller = vi.fn(() => true);
    act(() => {
      renderer = create(<HjmNativeProvider reducedMotion>
        {/* A responder prop React Native reads from any host view; its View type omits it. */}
        <View {...{ onScrollShouldSetResponder: screenScroller }}>
          <Sheet open title="맛집 적기" closeLabel="닫기" onOpenChange={onOpenChange} scrollable footer={<Text>저장</Text>}>
            <Text>입력 본문</Text>
          </Sheet>
        </View>
      </HjmNativeProvider>);
    });
    // React Native's bubble phase of onScrollShouldSetResponder: the scroller's ancestors, nearest first, until one
    // claims the scroll or stops the propagation.
    let stopped = false;
    const event = { stopPropagation: () => { stopped = true; } };
    for (let node = scroll().parent; node && !stopped; node = node.parent) {
      const handler = node.props.onScrollShouldSetResponder as ((e: typeof event) => boolean) | undefined;
      if (typeof handler === "function" && handler(event)) break;
    }
    expect(stopped).toBe(true);
    expect(screenScroller).not.toHaveBeenCalled();
  });

  it("keeps the body's touches from the screen scroller under the sheet", () => {
    // React Native 0.88's responder negotiation asks every ancestor without checking stopPropagation, so the screen's
    // ScrollView answers a scroll with its `_isTouching`, which its onTouchStart sets. The touch must not reach it.
    Object.defineProperty(Platform, "OS", { configurable: true, value: "ios" });
    const screenTouch = vi.fn();
    act(() => {
      renderer = create(<HjmNativeProvider reducedMotion>
        <View onTouchStart={screenTouch} onTouchMove={screenTouch} onTouchEnd={screenTouch} onTouchCancel={screenTouch}>
          <Sheet open title="혈압 적기" closeLabel="닫기" onOpenChange={onOpenChange} scrollable footer={<Text>저장</Text>}>
            <Text>입력 본문</Text>
          </Sheet>
        </View>
      </HjmNativeProvider>);
    });
    // EventTarget bubbling: the target's ancestors, nearest first, until one stops the propagation.
    for (const name of ["onTouchStart", "onTouchMove", "onTouchEnd", "onTouchCancel"] as const) {
      let stopped = false;
      const event = { stopPropagation: () => { stopped = true; } };
      for (let node = scroll().parent; node && !stopped; node = node.parent) {
        const handler = node.props[name] as ((e: typeof event) => void) | undefined;
        if (typeof handler === "function") handler(event);
      }
      expect(stopped).toBe(true);
    }
    expect(screenTouch).not.toHaveBeenCalled();
  });

  it("dismisses on release when an iOS keyboard pull reports its overscroll only at the end", () => {
    render(true, "ios");
    act(() => keyboard.__emit("keyboardWillChangeFrame", 260));
    touch(scroll());
    act(() => scroll().props.onScrollBeginDrag(scrollEvent(0)));
    act(() => scroll().props.onScrollEndDrag(scrollEvent(-20, -1)));
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
