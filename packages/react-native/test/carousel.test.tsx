import { carouselRecipe, type CarouselSelection } from "@hjmds/design-contracts/components/carousel";
// This proof file is listed by test/executed-scenarios.json; the workspace checker validates its cases against that registry.
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Animated, ScrollView, View } from "react-native";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { Carousel, type CarouselProps } from "../src/carousel.js";
import { IconButton } from "../src/actions.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

// The registered Native action proof is this focused test; the generic fixture omits adjustable navigation.
// componentId: "carousel"
const slides = [{ id: "a", label: "첫 소식" }, { id: "b", label: "다음 소식" }];
const base = { label: "새 소식", slides, labels: { previous: "이전", next: "다음", pause: "멈추기", resume: "재생하기", navigation: "소식 이동" },
  composeAccessibleName: ({ position, total, label }: { position: number; total: number; label: string }) => `${position}/${total} ${label}`,
  renderSlide: ({ label }: { label: string }) => <Text>{label}</Text>,
};
let renderer: ReactTestRenderer;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => { if (renderer) act(() => renderer.unmount()); vi.useRealTimers(); vi.restoreAllMocks(); });
async function render(props: Partial<Omit<CarouselProps, "currentKey" | "defaultCurrentKey" | "onCurrentKeyChange">> & CarouselSelection = {}, direction: "ltr" | "rtl" = "ltr", reducedMotion = false) {
  await act(async () => { renderer = create(<HjmNativeProvider direction={direction} reducedMotion={reducedMotion}><Carousel {...base} {...props} /></HjmNativeProvider>); });
}
const position = () => renderer.root.findAllByType(View).find((node) => node.props.accessibilityRole === "adjustable")!;
const next = () => renderer.root.findAllByType(IconButton).find((node) => node.props.label === "다음")!;

const frame = () => renderer.root.findAllByType(View).find((node) => node.props.onMoveShouldSetResponder)!;
/** A slide's place on screen: the shared track value plus the slide's own place on the strip. */
const placeOf = (index: number) => {
  const style = [renderer.root.findAllByType(Animated.View)[index]!.props.style].flat().reduce((all, part) => ({ ...all, ...(part || {}) }), {});
  return style.transform ? style.transform[0].translateX.current + style.transform[1].translateX : undefined;
};
const measure = (width = 300) => act(() => frame().props.onLayout({ nativeEvent: { layout: { width } } }));
/** Touches down and takes the responder at `dx`; the 10 that locked it is not travel. */
function grab(dx: number) {
  act(() => frame().props.onTouchStart());
  expect(frame().props.onMoveShouldSetResponder({}, { dx, dy: 2, numberActiveTouches: 1 })).toBe(true);
  act(() => frame().props.onResponderGrant({}, { dx: 0 }));
}
const drag = (dx: number) => act(() => frame().props.onResponderMove({}, { dx }));
const letGo = (vx = 0) => act(() => frame().props.onResponderRelease({}, { vx }));

describe("Native Carousel drag", () => {
  const three = [...slides, { id: "c", label: "마지막 소식" }];
  it.each([["ltr", 1], ["rtl", -1]] as const)("keeps the slides under the finger and turns the page without moving them (%s)", async (direction, sign) => {
    await render({ slides: three }, direction); measure();
    grab(-10 * sign); drag(-160 * sign);
    expect(placeOf(0)).toBeCloseTo(-160 * sign);
    expect(placeOf(1)).toBeCloseTo(140 * sign);
    expect(placeOf(2)).toBeUndefined();
    let atCommit: number | undefined;
    vi.spyOn(Animated, "spring").mockImplementationOnce(() => { atCommit = placeOf(1); return { start() {}, stop() {}, reset() {} } as never; });
    letGo();
    expect(position().props.accessibilityValue.now).toBe(2);
    expect(atCommit).toBeCloseTo(140 * sign);
  });
  it("settles on the next slide's place with the finger's speed, and drops the neighbours once it rests", async () => {
    await render({ slides: three }); measure();
    const settle = vi.spyOn(Animated, "spring");
    grab(-10); drag(-60); letGo(-2);
    expect(settle.mock.calls[0]![1]).toMatchObject({ toValue: -300, velocity: -2000, stiffness: 760, damping: 52, useNativeDriver: true });
    expect(position().props.accessibilityValue.now).toBe(2);
    expect([placeOf(0), placeOf(1), placeOf(2)]).toEqual([undefined, 0, undefined]);
  });
  it("holds back at an end and returns to a slide the owner keeps", async () => {
    await render({ slides: three }); measure();
    grab(10); drag(100);
    expect(placeOf(0)).toBeCloseTo((100 * 300 * 0.55) / 355);
    letGo(3);
    expect(position().props.accessibilityValue.now).toBe(1); expect(placeOf(0)).toBeCloseTo(0);
    const change = vi.fn();
    act(() => renderer.unmount());
    await render({ slides: three, currentKey: "a", onCurrentKeyChange: change }); measure();
    grab(-10); drag(-200); letGo();
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
    expect(position().props.accessibilityValue.now).toBe(1); expect(placeOf(0)).toBeCloseTo(0);
  });
  it("leaves a touch that set out vertically to the page", async () => {
    await render(); measure();
    act(() => frame().props.onTouchStart());
    expect(frame().props.onMoveShouldSetResponder({}, { dx: 3, dy: 12, numberActiveTouches: 1 })).toBe(false);
    expect(frame().props.onMoveShouldSetResponder({}, { dx: 60, dy: 14, numberActiveTouches: 1 })).toBe(false);
  });
  it("turns without tracking under reduced motion", async () => {
    await render({}, "ltr", true); measure();
    grab(-10); drag(-34);
    expect(placeOf(0)).toBe(0); expect(placeOf(1)).toBeUndefined();
    letGo(); expect(position().props.accessibilityValue.now).toBe(2); expect(placeOf(1)).toBe(0);
  });
  it("needs the rotation labels only with autoplay", async () => {
    const labels = { previous: "이전", next: "다음", navigation: "소식 이동" };
    await render({ labels }); expect(position().props.accessibilityValue.now).toBe(1);
    await expect(render({ labels, autoplay: { intervalMs: 1000 } })).rejects.toThrow(/pause and resume/);
  });
});

describe("Native Carousel", () => {
  it("keeps bounded slide content scrollable while navigation remains outside it", async () => {
    await render({ slideMaxHeight: 180, swipeEnabled: false });
    const panels = renderer.root.findAllByType(ScrollView);
    expect(panels).toHaveLength(2);
    expect(panels[0]!.props.style.maxHeight).toBe(180);
    expect(panels[0]!.findAllByType(IconButton)).toHaveLength(0);
    expect(panels[0]!.findAllByType(Text).some(node => node.props.children === "첫 소식")).toBe(true);
    act(() => next().props.onPress());
    expect(position().props.accessibilityValue.now).toBe(2);
    expect(panels[0]!.parent!.props.accessibilityElementsHidden).toBe(true);
    expect(panels[1]!.parent!.props.accessibilityElementsHidden).toBe(false);
  });
  it("reserveHeight keeps every slide in the layout, so the controls do not move", async () => {
    await render({ reserveHeight: true });
    const inert = renderer.root.findAllByType(Animated.View).find((node) => node.props.accessibilityElementsHidden)!;
    expect(inert.props.style[0]).toMatchObject({ opacity: 0, width: "100%", marginEnd: "-100%" });
    expect(inert.props.style[0].display).toBeUndefined();
  });
  it("keeps hidden content out of the accessibility tree and clamps adjustable actions", async () => {
    vi.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibility");
    await render();
    const hidden = renderer.root.findAllByType(Animated.View).filter((node) => node.props.accessibilityElementsHidden);
    expect(hidden).toHaveLength(1); expect(hidden[0]!.props.pointerEvents).toBe("none"); expect(hidden[0]!.props.importantForAccessibility).toBe("no-hide-descendants");
    act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
    expect(position().props.accessibilityValue.now).toBe(2);
    expect(announce).toHaveBeenCalledWith("2/2 다음 소식");
    act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
    expect(position().props.accessibilityValue.now).toBe(2);
    expect(announce).toHaveBeenCalledTimes(1);
  });
  it("publishes labeled adjustable and button actions for screen-reader navigation", async () => {
    vi.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    await render();
    expect(position().props.accessibilityLabel).toBe("새 소식: 1/2 첫 소식");
    expect(position().props.accessibilityActions).toEqual([
      { name: "increment", label: "다음" },
      { name: "decrement", label: "이전" },
    ]);
    // The dot row is the adjustable element (a page control); previous/next are separately named icon buttons.
    expect(renderer.root.findAllByType(IconButton).map((node) => [node.props.label, node.props.disabled])).toEqual([["이전", true], ["다음", false]]);
    act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
    expect(position().props.accessibilityValue.now).toBe(1);
    act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
    expect(position().props.accessibilityValue.now).toBe(2);
  });
  it("retains long localized copy in the slide, adjustable position, and navigation labels", async () => {
    const copy = "An unusually long product sentence with verylongunbrokenidentifierlikewordsthatmustwrap and a second clause that keeps going past one line.";
    await render({
      label: copy,
      labels: { previous: copy, next: copy, pause: copy, resume: copy, navigation: copy },
      slides: [{ id: "one", label: copy }, { id: "two", label: "다음 소식" }],
      renderSlide: ({ label }) => <Text>{label}</Text>,
    });
    expect(position().props.accessibilityLabel).toBe(`${copy}: 1/2 ${copy}`);
    expect(renderer.root.findAllByType(Text).some((node) => node.props.children === copy)).toBe(true);
    expect(renderer.root.findAllByType(View).some((node) => node.props.accessibilityLabel === copy)).toBe(true);
    const navButtons = renderer.root.findAllByType(IconButton);
    expect(navButtons.some((node) => node.props.label === copy)).toBe(true);
  });
  it("leaves horizontal gestures to content while retaining button and adjustable navigation", async () => {
    await render({ swipeEnabled: false });
    expect(renderer.root.findAllByType(View).some(node => node.props.onMoveShouldSetResponder)).toBe(false);
    act(() => next().props.onPress());
    expect(position().props.accessibilityValue.now).toBe(2);
    act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
    expect(position().props.accessibilityValue.now).toBe(1);
  });
  it("reports controlled intent and retains the owner's current key", async () => {
    const change = vi.fn(); await render({ currentKey: "a", onCurrentKeyChange: change });
    act(() => next().props.onPress()); expect(change).toHaveBeenCalledWith("b"); expect(position().props.accessibilityValue.now).toBe(1);
  });
  it("advances only after the screen-reader check and stops after user interaction", async () => {
    vi.useFakeTimers(); await render({ autoplay: { intervalMs: 1000 } });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(position().props.accessibilityValue.now).toBe(2);
    act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); }); expect(position().props.accessibilityValue.now).toBe(1);
  });
  it.each([[true, false], [false, true]])("never rotates with screenReader=%s and reducedMotion=%s", async (screenReader, reducedMotion) => {
    vi.useFakeTimers(); vi.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(screenReader!);
    await render({ autoplay: { intervalMs: 1000 } }, "ltr", reducedMotion!);
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); }); expect(position().props.accessibilityValue.now).toBe(1);
  });
});

it("recovers an uncontrolled removed slide at its previous position and keeps controls consistent", async () => {
  const three = [...slides, { id: "c", label: "마지막 소식" }]; const change = vi.fn();
  const view = (items: typeof three) => <HjmNativeProvider><Carousel {...base} slides={items} defaultCurrentKey="b" onCurrentKeyChange={change} /></HjmNativeProvider>;
  await act(async () => { renderer = create(view(three)); });
  await act(async () => renderer.update(view([three[0]!, three[2]!])));
  expect(position().props.accessibilityValue.text).toBe("2/2 마지막 소식");
  expect(next().props.disabled).toBe(true);
  expect(change).toHaveBeenCalledExactlyOnceWith("c");
  await act(async () => renderer.update(view(three)));
  expect(position().props.accessibilityValue.text).toBe("3/3 마지막 소식");
  await act(async () => renderer.update(view(slides)));
  expect(position().props.accessibilityValue.text).toBe("2/2 다음 소식");
  await act(async () => renderer.update(view([{ id: "x", label: "새 항목" }])));
  expect(position().props.accessibilityValue.text).toBe("1/1 새 항목");
  expect(next().props.disabled).toBe(true);
  expect(renderer.root.findAllByType(IconButton).find(node => node.props.label === "이전")?.props.disabled).toBe(true);
  expect(change.mock.calls).toEqual([["c"], ["b"], ["x"]]);
});

it.each(["default", "controlled"])("still rejects an initially invalid %s key", async kind => {
  await expect(render(kind === "default" ? { defaultCurrentKey: "missing" } : { currentKey: "missing", onCurrentKeyChange() {} })).rejects.toThrow(/currentKey/);
});

describe("Native PageIndicator", () => {
  it("names the current page in one adjustable row and requests pages from dots and actions", async () => {
    const { PageIndicator } = await import("../src/carousel.js");
    const { Pressable } = await import("react-native");
    const onChange = vi.fn();
    await act(async () => {
      renderer = create(<HjmNativeProvider><PageIndicator label="Home pages" count={3} currentIndex={1} onCurrentIndexChange={onChange}
        labels={{ previous: "Previous page", next: "Next page" }} composeAccessibleName={({ position, total }) => `Page ${position} of ${total}`} /></HjmNativeProvider>);
    });
    const row = position();
    expect(row.props.accessibilityLabel).toBe("Home pages: Page 2 of 3");
    expect(row.props.accessibilityValue).toMatchObject({ min: 1, max: 3, now: 2 });
    expect(row.props.accessibilityActions.map((action: { label: string }) => action.label)).toEqual(["Next page", "Previous page"]);
    act(() => row.props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    act(() => renderer.root.findAllByType(Pressable)[0]!.props.onPress());
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(renderer.root.findAllByType(Pressable)).toHaveLength(3);
  });
});


it("keeps a bounded PageIndicator current page absolute in compact and adjustable modes", async () => {
  const { PageIndicator } = await import("../src/carousel.js");
  const { Pressable } = await import("react-native");
  const change = vi.fn();
  const props = { label: "Home pages", count: 9, currentIndex: 8, maxVisibleDots: 5, onCurrentIndexChange: change,
    labels: { previous: "Previous", next: "Next" }, composeAccessibleName: ({ position, total }: { position: number; total: number }) => `Page ${position} of ${total}` };
  await act(async () => { renderer = create(<HjmNativeProvider><PageIndicator {...props} interactive={false} /></HjmNativeProvider>); });
  const compact = renderer.root.findAllByType(View).find(node => node.props.accessibilityRole === "image")!;
  expect(compact.props.accessibilityLabel).toBe("Page 9 of 9");
  expect(compact.findAllByType(View)).toHaveLength(6);
  expect(renderer.root.findAllByType(Pressable)).toHaveLength(0);
  expect(compact.props.onAccessibilityAction).toBeUndefined();
  await act(async () => { renderer.update(<HjmNativeProvider><PageIndicator {...props} /></HjmNativeProvider>); });
  expect(position().props.accessibilityValue).toMatchObject({ min: 1, max: 9, now: 9, text: "Page 9 of 9" });
  expect(renderer.root.findAllByType(Pressable)).toHaveLength(5);
  act(() => renderer.root.findAllByType(Pressable)[0]!.props.onPress());
  expect(change).toHaveBeenLastCalledWith(4);
  act(() => position().props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
  expect(change).toHaveBeenLastCalledWith(7);
});

it("passes the dot density and window to its indicator", async () => {
  const { PageIndicator } = await import("../src/carousel.js");
  const { Pressable } = await import("react-native");
  const many = Array.from({ length: 9 }, (_, index) => ({ id: `s${index}`, label: `${index + 1}` }));
  await render({ slides: many, defaultCurrentKey: "s0", indicator: { density: "compact", maxVisibleDots: 5 } });
  const dots = renderer.root.findByType(PageIndicator).findAllByType(Pressable);
  expect(dots).toHaveLength(5);
  expect(dots[0]!.props.style.width).toBe(carouselRecipe.dot.compactHitWidth);
});
