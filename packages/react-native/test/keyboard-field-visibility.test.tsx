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

function render(fieldBottom: number, shared = true, region: ReturnType<typeof createRegionKeyboardOwnership> | null = null, contentBottom?: number) {
  const scrollTo = vi.fn();
  type Measure = (x: number, y: number, width: number, height: number) => void;
  const input = { measureInWindow: (read: Measure) => read(0, 320, 200, Math.min(100, fieldBottom - 340)) };
  // The body's content, for the field after the focused one; none measured unless a test gives it.
  const inner = contentBottom === undefined ? null : { measureInWindow: (read: Measure) => read(0, 100, 200, contentBottom - 100) };
  const viewport = { scrollTo, getInnerViewRef: () => inner, measureInWindow: (read: Measure) => read(0, 100, 200, 300) };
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
// Utilverse QA round 37 가3: a keyboard host may be hearing a sheet's keyboard, so it moves only for its field.
it("moves a keyboard host no further than its field, however the content goes on", () => {
  expect(render(380, true, null, 900)).not.toHaveBeenCalled();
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

// The hook is called where the overlay is rendered, outside the overlay, and its scroller is inside.
it.each([[true, 1], [false, 0]] as const)("reveals a sheet's field for a scroller the component around the sheet put in it (in the sheet: %s)", (inSheet, times) => {
  type Measure = (x: number, y: number, width: number, height: number) => void;
  const scrollTo = vi.fn();
  const input = { measureInWindow: (read: Measure) => read(0, 480, 200, 40) };
  const inner = { contains: (node: unknown) => node === input };
  const scroller = { scrollTo, getInnerViewRef: () => inner, measureInWindow: (read: Measure) => read(0, 100, 200, 300) };
  Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => input } });
  function EditSheet() {
    const scroll = useRef(scroller as unknown as ComponentRef<typeof ScrollView>);
    useScrollFocusedInputIntoView(scroll);
    return <Sheet open title="Edit" closeLabel="Close"><TextInput /></Sheet>;
  }
  act(() => { tree = create(<HjmNativeProvider reducedMotion><EditSheet /></HjmNativeProvider>, { createNodeMock: element => element.type === "TextInput" ? input : {
    contains: (node: unknown) => node === input || (inSheet && node === inner),
    measureInWindow: (read: Measure) => read(0, 0, 200, 800),
  } }); });
  act(() => tree!.root.findAll(node => typeof node.type === "string" && node.props.role === "dialog")[0]!.props.onFocus({}));
  act(() => (Keyboard as typeof Keyboard & { __emit(event: string, height: number): void }).__emit("keyboardDidShow", 300));
  expect(scrollTo).toHaveBeenCalledTimes(times);
});

// A scrollable Sheet keeps its focused field above its footer and the keyboard (2026-12-13 Utilverse 맛집 sheet).
// The viewport is the body ScrollView (window y 100–400, so 384 with the margin); the field frame starts at 300.
describe("scrollable Sheet", () => {
  type Measure = (x: number, y: number, width: number, height: number) => void;
  function renderSheet(field: "textarea" | "number", props: { scrollable?: boolean; content?: { bottom: number }; bare?: boolean } = {}) {
    const frame = { bottom: 500 };
    const viewport = { bottom: 400 };
    // The body's content, for the field after the focused one; none measured unless a test gives it.
    const inner = props.content ? { measureInWindow: (read: Measure) => read(0, 100, 200, props.content!.bottom - 100) } : null;
    const input = { measureInWindow: (read: Measure) => read(0, 320, 200, 40) };
    const scrollTo = vi.fn();
    Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => input } });
    act(() => { tree = create(<HjmNativeProvider reducedMotion>
      <Sheet open title="맛집 적기" closeLabel="닫기" scrollable={props.scrollable ?? true} {...(props.bare ? { safeAreaInsets: { bottom: 34 } } : { footer: <Text>저장하기</Text> })}>
        {field === "textarea" ? <TextArea label="메모" description="0/80" />
          : <NumberField label="인원" min={0} max={9} decrementLabel="줄이기" incrementLabel="늘리기" description="최대 9명" />}
      </Sheet>
    </HjmNativeProvider>, { createNodeMock: element => {
      if (element.type === "TextInput") return input;
      if (element.type === "AnimatedScrollView") return { scrollTo, getInnerViewRef: () => inner, measureInWindow: (read: Measure) => read(0, 100, 200, viewport.bottom - 100) };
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
    const { frame, viewport, scrollTo, body, focusHost } = renderSheet("textarea");
    act(() => focusHost()!.props.onFocus());
    act(() => body().props.onScroll({ nativeEvent: { contentOffset: { y: 116 } } }));
    frame.bottom = 420; // the field grew a line after the body scrolled by 116
    act(() => body().props.onContentSizeChange(200, 900));
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 152, animated: false });
    act(() => body().props.onScroll({ nativeEvent: { contentOffset: { y: 152 } } }));
    frame.bottom = 384;
    scrollTo.mockClear();
    viewport.bottom = 350;
    act(() => body().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 250 } } }));
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 202, animated: false });
  });
  // 2026-12-17 Utilverse iOS 27 QA: a sheet that fit its fields cut its viewport for the keyboard, and the tapped last
  // field stayed hidden until the ScrollView's onLayout came back and an animated scroll brought it in (about 0.6 s).
  // With motion the body moves along from the start instead (keyboard-glide.test.tsx); this is what is left at the cut.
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
  // Utilverse QA round 37 가3 (D, 학원비 추가): under a number field's keypad the 「낼 날」 field after it stood at the
  // footer's edge, its label showing, and a tap on it pressed 저장하기.
  it("keeps the field after the focused one in view, as far as the content and the focused field's top allow", () => {
    const { frame, viewport, scrollTo, focusHost } = renderSheet("number", { content: { bottom: 900 } });
    frame.bottom = 380; // the field (300–380) shows whole above 384
    act(() => focusHost()!.props.onFocus());
    // One more field of its size ends at 460: 460 - 384, under the 184 of room above it (300 - 116).
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 76, animated: true });
    scrollTo.mockClear();
    viewport.bottom = 250; // the keyboard leaves a strip: the room above the field (184) is all it may go
    act(() => (Keyboard as typeof Keyboard & { __emit(event: string, height: number): void }).__emit("keyboardDidShow", 300));
    // The sheet meets the keyboard's cut in its own commit, unanimated (see above).
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: 184 }));
  });
  // With a hardware keyboard nothing lifts the sheet: its body ends 24 past the screen's edge, 34 of which is the safe area.
  it("brings a field above the home indicator where the body runs to the screen's edge", () => {
    const { scrollTo, focusHost } = renderSheet("textarea", { bare: true });
    act(() => focusHost()!.props.onFocus());
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 116 + 34 + 24, animated: true });
  });
  it("goes no further than its content for the field after the focused one", () => {
    const { frame, scrollTo, focusHost } = renderSheet("number", { content: { bottom: 420 } });
    frame.bottom = 380;
    act(() => focusHost()!.props.onFocus());
    // Content ends 20 below the viewport (420 - 400).
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 20, animated: true });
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
