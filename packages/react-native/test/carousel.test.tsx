import { carouselRecipe, type CarouselSelection } from "@hjmds/design-contracts/components/carousel";
// This proof file is listed by test/executed-scenarios.json; the workspace checker validates its cases against that registry.
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, ScrollView, View } from "react-native";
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
    const inert = renderer.root.findAllByType(View).find((node) => node.props.accessibilityElementsHidden && node.props.pointerEvents === "none")!;
    expect(inert.props.style).toMatchObject({ opacity: 0, width: "100%", marginEnd: "-100%" });
    expect(inert.props.style.display).toBeUndefined();
  });
  it("keeps hidden content out of the accessibility tree and clamps adjustable actions", async () => {
    vi.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibility");
    await render();
    // Slides only: the drawn previous/next chevrons are hidden decoration too.
    const hidden = renderer.root.findAllByType(View).filter((node) => node.props.accessibilityElementsHidden && node.props.pointerEvents === "none");
    expect(hidden).toHaveLength(1); expect(hidden[0]!.props.importantForAccessibility).toBe("no-hide-descendants");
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
  it.each(["ltr", "rtl"] as const)("moves one card for a deliberate horizontal swipe in %s", async (direction) => {
    await render({}, direction);
    const track = renderer.root.findAllByType(View).find((node) => node.props.onMoveShouldSetResponder)!;
    expect(track.props.onMoveShouldSetResponder({}, { dx: 5, dy: 70 })).toBe(false);
    expect(track.props.onMoveShouldSetResponder({}, { dx: 60, dy: 5 })).toBe(true);
    act(() => track.props.onResponderRelease({}, { dx: direction === "ltr" ? -60 : 60 }));
    expect(position().props.accessibilityValue.now).toBe(2);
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
