import type { ComponentRef } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { useRef } from "react";
import { Animated, Keyboard, Platform, TextInput, View, type ScrollView } from "react-native";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { useScrollFocusedInputIntoView } from "../src/keyboard.js";
import { TextArea } from "../src/inputs.js";
import { NumberField } from "../src/number-field.js";
import { Sheet } from "../src/overlays.js";
import { Text } from "../src/primitives.js";
import { createRegionKeyboardOwnership, RegionKeyboardOwnershipContext } from "../src/internal/region-keyboard-ownership.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const originalState = Object.getOwnPropertyDescriptor(TextInput, "State");
let tree: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined;
  if (originalState) Object.defineProperty(TextInput, "State", originalState);
  else Reflect.deleteProperty(TextInput, "State");
});

function render(fieldBottom: number, shared = true, region: ReturnType<typeof createRegionKeyboardOwnership> | null = null) {
  const scrollTo = vi.fn();
  type Measure = (x: number, y: number, width: number, height: number) => void;
  const input = { measureInWindow: (read: Measure) => read(0, 320, 200, Math.min(100, fieldBottom - 340)) };
  const viewport = { scrollTo, measureInWindow: (read: Measure) => read(0, 100, 200, 300) };
  function Body() {
    const scroll = useRef(viewport as unknown as ComponentRef<typeof ScrollView>);
    useScrollFocusedInputIntoView(scroll);
    return shared ? <TextArea label="Message" description="0/80" /> : <TextInput />;
  }
  Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => input } });
  act(() => { tree = create(<HjmNativeProvider reducedMotion>
    <RegionKeyboardOwnershipContext.Provider value={region}><Body /></RegionKeyboardOwnershipContext.Provider>
  </HjmNativeProvider>, { createNodeMock: element => {
    if (element.type === "TextInput") return input;
    return { measureInWindow: (read: Measure) => (element.props as { collapsable?: boolean }).collapsable === false
      ? read(0, 300, 200, fieldBottom - 300) : read(0, 0, 200, 800) };
  } }); });
  act(() => (Keyboard as typeof Keyboard & { __emit(event: string, height: number): void }).__emit("keyboardDidShow", 300));
  return scrollTo;
}

it("scrolls the whole shared field, including the support line, above the footer", () => {
  expect(render(500)).toHaveBeenCalledWith({ y: 116, animated: true });
});
it("leaves a fully visible shared field in place", () => {
  expect(render(380)).not.toHaveBeenCalled();
});
it("still reveals a native input outside an HJM field", () => {
  expect(render(500, false)).toHaveBeenCalledWith({ y: 36, animated: true });
});
// 2026-12-17 Utilverse draft page: the preview's screen scrolled its body for the page's own field below the region.
it("in an OverlayRegion, reveals only while the region owns the keyboard", () => {
  // The region's field keeps its focus throughout (the claim holds).
  const region = createRegionKeyboardOwnership(() => true);
  expect(render(500, true, region)).not.toHaveBeenCalled();
  act(() => tree?.unmount()); tree = undefined;
  region.set(true);
  expect(render(500, true, region)).toHaveBeenCalledWith({ y: 116, animated: true });
});

// A scrollable Sheet keeps its focused field above its footer and the keyboard (2026-12-13 Utilverse 맛집 sheet).
// The viewport is the body ScrollView (window y 100–400, so 384 with the margin); the field frame starts at 300.
describe("scrollable Sheet", () => {
  type Measure = (x: number, y: number, width: number, height: number) => void;
  function renderSheet(field: "textarea" | "number", props: { scrollable?: boolean } = {}) {
    const frame = { bottom: 500 };
    const viewport = { bottom: 400 };
    const input = { measureInWindow: (read: Measure) => read(0, 320, 200, 40) };
    const scrollTo = vi.fn();
    Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => input } });
    act(() => { tree = create(<HjmNativeProvider reducedMotion>
      <Sheet open title="맛집 적기" closeLabel="닫기" scrollable={props.scrollable ?? true} footer={<Text>저장하기</Text>}>
        {field === "textarea" ? <TextArea label="메모" description="0/80" />
          : <NumberField label="인원" min={0} max={9} decrementLabel="줄이기" incrementLabel="늘리기" description="최대 9명" />}
      </Sheet>
    </HjmNativeProvider>, { createNodeMock: element => {
      if (element.type === "TextInput") return input;
      if (element.type === "AnimatedScrollView") return { scrollTo, measureInWindow: (read: Measure) => read(0, 100, 200, viewport.bottom - 100) };
      return { measureInWindow: (read: Measure) => (element.props as { collapsable?: boolean }).collapsable === false
        ? read(0, 300, 200, frame.bottom - 300) : read(0, 0, 200, 800) };
    } }); });
    const body = () => tree!.root.findAllByType(Animated.ScrollView)[0]!;
    const focusHost = () => tree!.root.findAll(node => node.type === View && typeof node.props.onFocus === "function")[0];
    return { frame, viewport, scrollTo, body, focusHost };
  }

  it("follows focus that moves inside it while the keyboard is already up, without a keyboard event", () => {
    const { scrollTo, focusHost } = renderSheet("textarea");
    act(() => focusHost()!.props.onFocus());
    // The whole field, its support line included, ends 16 above the viewport bottom: 500 - 384.
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 116, animated: true });
  });
  it("follows a multi-line field as it grows and when the keyboard shrinks the viewport", () => {
    const { frame, scrollTo, body, focusHost } = renderSheet("textarea");
    act(() => focusHost()!.props.onFocus());
    act(() => body().props.onScroll({ nativeEvent: { contentOffset: { y: 116 } } }));
    frame.bottom = 420; // the field grew a line after the body scrolled by 116
    act(() => body().props.onContentSizeChange(200, 900));
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 152, animated: false });
    scrollTo.mockClear();
    act(() => body().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 300 } } }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
  // 2026-12-17 Utilverse iOS 27 QA: a sheet that fit its fields cut its viewport for the keyboard, and the tapped last
  // field stayed hidden until the ScrollView's onLayout came back and an animated scroll brought it in (about 0.6 s).
  it("follows the keyboard's cut of its viewport in the commit that makes it, without animating", () => {
    // iOS: the sheet meets the keyboard at keyboardWillChangeFrame, before keyboardDidShow's own reveal.
    const platform = Platform as { OS: string };
    const os = platform.OS;
    platform.OS = "ios";
    onTestFinished(() => { platform.OS = os; });
    const { frame, viewport, scrollTo, focusHost } = renderSheet("textarea");
    frame.bottom = 380; // the whole field shows above the footer before the keyboard
    act(() => focusHost()!.props.onFocus());
    expect(scrollTo).not.toHaveBeenCalled();
    viewport.bottom = 300; // the lift leaves the body 200 tall
    act(() => (Keyboard as typeof Keyboard & { __emit(event: string, height: number): void }).__emit("keyboardWillChangeFrame", 300));
    // No onLayout was delivered: the sheet's layout effect for the lift moved the body. 380 - (300 - 16).
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 96, animated: false });
  });
  it("reveals the whole NumberField, support line included", () => {
    const { scrollTo, focusHost } = renderSheet("number");
    act(() => focusHost()!.props.onFocus());
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 116, animated: true });
  });
  it("leaves its body alone for a keyboard raised by an input whose focus did not pass through it", () => {
    const { scrollTo } = renderSheet("textarea");
    act(() => (Keyboard as typeof Keyboard & { __emit(event: string, height: number): void }).__emit("keyboardDidShow", 300));
    expect(scrollTo).not.toHaveBeenCalled();
  });
  it("adds no focus host to a body that does not scroll", () => {
    const { focusHost } = renderSheet("textarea", { scrollable: false });
    expect(focusHost()).toBeUndefined();
  });
});
