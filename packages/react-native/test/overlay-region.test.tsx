// OverlayRegion (CONTAINED_OVERLAY_DESIGN §2-3, §5, 2026-12-08): overlays opened below a region present in its layer,
// not a window-level Modal, and the region owns stacking, Android back, accessibility hiding, insets and the keyboard
// viewport. react-native-teleport is native; a fake portal stands in, so these tests prove the wiring, not the device.
import { createElement, Fragment, type ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { BackHandler, Keyboard, LayoutAnimation, Modal, StyleSheet, TextInput, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { AlertDialog, Dialog, Sheet } from "../src/overlays.js";
import { Menu } from "../src/navigation.js";
import { Select } from "../src/forms.js";
import { ImageViewer } from "../src/image-viewer.js";
import {
  OverlayPresenter,
  useOverlayKeyboardViewport,
  useOverlaySafeAreaInsets,
} from "../src/internal/overlay-containment.js";
import { OverlayRegion, type OverlayRegionProps } from "../src/overlay-region.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";
import { ScreenLayout } from "../src/screens.js";
import { useInsideKeyboardAvoidance } from "../src/keyboard.js";

vi.mock("react-native-teleport", () => ({
  PortalProvider: ({ children }: { children: ReactNode }) => createElement(Fragment, null, children),
  PortalHost: (props: Readonly<Record<string, unknown>>) => createElement("PortalHost", props),
  // Renders in place, tagged with its target host; the native module would re-parent it into that host.
  Portal: ({ hostName, children }: { hostName?: string; children?: ReactNode }) => createElement("Portal", { hostName }, children),
}));
vi.mock("react-native-reanimated", () => import("./reanimated.stub.js"));
vi.mock("react-native-gesture-handler", () => ({ GestureHandlerRootView: "GestureRoot" }));
vi.mock("react-native-zoom-toolkit", () => ({
  Gallery: (props: { data: unknown[]; renderItem: (item: unknown) => ReactNode; initialIndex: number }) =>
    createElement("Gallery", props, props.renderItem(props.data[props.initialIndex])),
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const regionInsets = { top: 0, right: 0, bottom: 34, left: 0 };
// The region's window frame: below a 50pt host bar, 450pt tall, in the 800×600 mock window.
const nodeMock = () => ({ measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => callback(0, 50, 800, 450) });

function tree(node: ReactNode, props: Partial<OverlayRegionProps> = {}) {
  return (
    <HjmNativeProvider reducedMotion theme="light">
      <OverlayRegion safeAreaInsets={regionInsets} {...props}>{node}</OverlayRegion>
    </HjmNativeProvider>
  );
}
function render(node: ReactNode, props: Partial<OverlayRegionProps> = {}) {
  act(() => {
    if (renderer) renderer.update(tree(node, props));
    else renderer = create(tree(node, props), { createNodeMock: nodeMock });
  });
  return renderer!;
}
const host = () => renderer!.root.findByType("PortalHost" as never) as ReactTestInstance;
const portals = () => renderer!.root.findAllByType("Portal" as never) as ReactTestInstance[];
/** The presenter's root inside each portal, in tree order (an outer overlay before one opened inside it). */
const layers = () => portals().map((portal) => portal.children[0] as ReactTestInstance);
const content = () => renderer!.root.findAll((node) => typeof node.type === "string" && node.props.importantForAccessibility !== undefined
  && node.props.collapsable === false)[0]!;
/**
 * A field of the region taking focus as on device: React Native records it (TextInput.State, which the region reads to
 * know its field still has focus) before the focus event bubbles to the region. `null` blurs it the same way.
 */
let focusedField: object | null = null;
const regionField = {};
const focusRegionField = (field: object | null) => act(() => {
  const previous = focusedField;
  focusedField = field;
  if (field) content().props.onFocus({ target: field });
  else if (previous) content().props.onBlur({ target: previous });
});
const regionRoot = () => renderer!.root.findAll((node) => (node.type as unknown) === "View"
  && (StyleSheet.flatten(node.props.style) as { overflow?: string } | undefined)?.overflow === "hidden")[0]!;

/**
 * A layout event shaped like React Native's own: a class instance whose `nativeEvent` is a getter with no setter.
 * A plain object hid that writing to it (or to an object derived from it) throws on device (2026-12-08 simulator).
 */
class NativeLayoutEvent {
  readonly #payload = { layout: { x: 0, y: 0, width: 800, height: 450 } };
  get nativeEvent() { return this.#payload; }
  readonly currentTarget = {};
  readonly target = {};
}
const layoutEvent = () => new NativeLayoutEvent();

/** BackHandler listeners in registration order; the newest live one is what Android calls first. */
function captureBack() {
  type Handler = Parameters<typeof BackHandler.addEventListener>[1];
  const live: Handler[] = [];
  const add = vi.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
    live.push(handler);
    return { remove: () => void live.splice(live.indexOf(handler), 1) };
  });
  // The region's handler ignores the event; the real one carries a nativeEvent the mock has no use for.
  return { add, press: () => live.at(-1)?.({} as Parameters<Handler>[0]) };
}

it("presents Sheet, Dialog, AlertDialog, Menu and ImageViewer in the region's layer instead of a Modal", () => {
  render(<>
    <Sheet open title="시트" closeLabel="닫기"><Text>시트 본문</Text></Sheet>
    <Dialog open title="제목" closeLabel="닫기"><Text>본문</Text></Dialog>
    <AlertDialog open request={{ mode: "confirm", title: "삭제할까요", description: "되돌릴 수 없어요", confirmLabel: "삭제", cancelLabel: "취소" }} />
    <Menu open triggerLabel="메뉴" dismissLabel="닫기" items={[{ id: "a", label: "가" }]} />
    <ImageViewer open items={[{ id: "photo", uri: "file:///A.png", label: "사진" }]} onClose={() => undefined}
      safeAreaInsets={{ top: 0, bottom: 34 }} closeLabel="닫기" previousLabel="이전" nextLabel="다음"
      loadingLabel="불러오는 중" errorLabel="표시 실패" retryLabel="재시도" />
  </>);
  expect(renderer!.root.findAllByType(Modal)).toHaveLength(0);
  const name = host().props.name as string;
  expect(name).toMatch(/^hjm-overlay-region/);
  expect(portals()).toHaveLength(5);
  for (const portal of portals()) expect(portal.props.hostName).toBe(name);
  expect(portals()[0]!.findByProps({ children: "시트 본문" })).toBeDefined();
  // The layer fills the region, and the region clips: nothing below it reaches the host's top bar.
  expect(host().props.style).toMatchObject({ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 });
  expect(regionRoot().props.collapsable).toBe(false);
});

it("gives every mounted region its own host name", () => {
  act(() => {
    renderer = create(<HjmNativeProvider reducedMotion>
      <OverlayRegion safeAreaInsets={regionInsets}><View /></OverlayRegion>
      <OverlayRegion safeAreaInsets={regionInsets}><View /></OverlayRegion>
    </HjmNativeProvider>, { createNodeMock: nodeMock });
  });
  const names = (renderer!.root.findAllByType("PortalHost" as never) as ReactTestInstance[]).map((node) => node.props.name);
  expect(new Set(names).size).toBe(2);
});

it("re-supplies Modal's onShow once and onDismiss once after the portal is gone", () => {
  vi.useFakeTimers();
  const onShow = vi.fn(), onDismiss = vi.fn();
  const presenter = (visible: boolean) => (
    <OverlayPresenter visible={visible} transparent animationType="none" onShow={onShow} onDismiss={onDismiss}>
      <View testID="layer-content" />
    </OverlayPresenter>
  );
  render(presenter(true));
  const layout = layoutEvent();
  act(() => layers()[0]!.props.onLayout(layout));
  act(() => layers()[0]!.props.onLayout(layout));
  expect(onShow).toHaveBeenCalledTimes(1);
  // Modal's shape (no payload), as a new object: the RN layout event is never written to.
  expect(onShow.mock.calls[0]![0]).toMatchObject({ nativeEvent: null, type: "show" });
  expect(onShow.mock.calls[0]![0]).not.toBe(layout);
  expect(layout.nativeEvent.layout.height).toBe(450);
  render(presenter(false));
  expect(portals()).toHaveLength(0);
  expect(onDismiss).not.toHaveBeenCalled();
  act(() => { vi.runOnlyPendingTimers(); });
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

it("completes a Sheet dismissal once, and a reopen during exit presents again without completing", () => {
  vi.useFakeTimers();
  const onDismissComplete = vi.fn();
  const sheet = (open: boolean) => <Sheet closeLabel="닫기" onDismissComplete={onDismissComplete} open={open} title="필터" />;
  render(sheet(true));
  act(() => layers()[0]!.props.onLayout(layoutEvent()));
  render(sheet(false));
  act(() => { vi.runOnlyPendingTimers(); });
  expect(onDismissComplete).toHaveBeenCalledTimes(1);
  expect(onDismissComplete).toHaveBeenCalledWith({ reason: "programmatic" });

  onDismissComplete.mockClear();
  render(sheet(true));
  render(sheet(false));
  render(sheet(true));
  act(() => { vi.runOnlyPendingTimers(); });
  expect(portals()).toHaveLength(1);
  expect(onDismissComplete).not.toHaveBeenCalled();
});

it("stacks an inner Select above its Sheet and hides what is below from touch and accessibility", () => {
  const items = [{ id: "ko", label: "한국어", textValue: "한국어" }];
  const sheet = (selectOpen: boolean) => (
    <Sheet open title="설정" closeLabel="닫기">
      <Select open={selectOpen} onOpenChange={() => undefined} label="언어" placeholder="선택" dismissLabel="닫기" items={items} />
    </Sheet>
  );
  render(sheet(false));
  expect(content().props).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });
  expect(layers()[0]!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false });

  render(sheet(true));
  const [outer, inner] = layers();
  expect(layers()).toHaveLength(2);
  expect(inner!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false, importantForAccessibility: "auto" });
  expect(outer!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });

  render(sheet(false));
  expect(layers()[0]!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false });
});

it("keeps an inner Select on top when the region's value changes under an open stack", () => {
  // 2026-12-08 simulator: re-registering on every containment change (insets, layer frame: a keyboard or the host's
  // bottom bar resizing the region) put the outer Sheet back on top, so the inner one stopped taking touches.
  const back = captureBack();
  const outerChange = vi.fn(), innerChange = vi.fn();
  const items = [{ id: "ko", label: "한국어", textValue: "한국어" }];
  const sheet = (selectOpen: boolean) => (
    <Sheet open title="설정" closeLabel="닫기" onOpenChange={outerChange}>
      <Select open={selectOpen} onOpenChange={innerChange} label="언어" placeholder="선택" dismissLabel="닫기" items={items} />
    </Sheet>
  );
  render(sheet(false));
  render(sheet(true));
  render(sheet(true), { safeAreaInsets: { ...regionInsets, bottom: 0 } });
  const [outer, inner] = layers();
  expect(inner!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false });
  expect(outer!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true });
  act(() => { back.press(); });
  expect(innerChange).toHaveBeenCalledWith(false, expect.anything());
  expect(outerChange).not.toHaveBeenCalled();
});

it("stacks by nesting when a Sheet mounts with its inner Select already open", () => {
  // Opened in one render, the inner presenter's effects run before its container's; registration order put the Sheet on
  // top of its own Select (2026-12-08). Nesting, not effect order, decides the stack.
  const back = captureBack();
  const outerChange = vi.fn(), innerChange = vi.fn();
  const items = [{ id: "ko", label: "한국어", textValue: "한국어" }];
  const sheet = (selectOpen: boolean) => (
    <Sheet open title="설정" closeLabel="닫기" onOpenChange={outerChange}>
      <Select open={selectOpen} onOpenChange={innerChange} label="언어" placeholder="선택" dismissLabel="닫기" items={items} />
    </Sheet>
  );
  render(sheet(true));
  expect(layers()).toHaveLength(2);
  const [outer, inner] = layers();
  expect(inner!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false });
  expect(outer!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true });
  act(() => { back.press(); });
  expect(innerChange).toHaveBeenCalledWith(false, expect.anything());
  expect(outerChange).not.toHaveBeenCalled();

  render(sheet(false));
  expect(layers()).toHaveLength(1);
  expect(layers()[0]!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false });
});

it("keeps open order for sibling overlays", () => {
  const dialog = (secondOpen: boolean) => <>
    <Dialog open title="첫째" closeLabel="닫기"><Text>첫째 본문</Text></Dialog>
    <Dialog open={secondOpen} title="둘째" closeLabel="닫기"><Text>둘째 본문</Text></Dialog>
  </>;
  render(dialog(false));
  render(dialog(true));
  const [first, second] = layers();
  expect(second!.findByProps({ children: "둘째 본문" })).toBeDefined();
  expect(second!.props.pointerEvents).toBe("auto");
  expect(first!.props.pointerEvents).toBe("none");
});

it("tells the host when an overlay opens and when the last one closes", () => {
  const onOpenChange = vi.fn();
  const sheets = (first: boolean, second: boolean) => <>
    <Sheet open={first} title="첫째" closeLabel="닫기" />
    <Dialog open={second} title="둘째" closeLabel="닫기"><Text>본문</Text></Dialog>
  </>;
  render(sheets(false, false), { onOpenChange });
  expect(onOpenChange).not.toHaveBeenCalled();
  render(sheets(true, false), { onOpenChange });
  render(sheets(true, true), { onOpenChange });
  render(sheets(false, true), { onOpenChange });
  expect(onOpenChange.mock.calls).toEqual([[true]]);
  render(sheets(false, false), { onOpenChange });
  expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
});

it("leaves the content readable and pressable while nothing is open", () => {
  render(<Sheet open={false} title="시트" closeLabel="닫기" />);
  expect(content().props).toMatchObject({ accessibilityElementsHidden: false, importantForAccessibility: "auto" });
});

it("sends Android back to the topmost overlay only, and consumes it even when the close is refused", () => {
  const back = captureBack();
  const outerChange = vi.fn(), innerChange = vi.fn();
  const items = [{ id: "ko", label: "한국어", textValue: "한국어" }];
  const sheet = (selectOpen: boolean) => (
    // Controlled and never closed by its owner: every close request is refused.
    <Sheet open title="설정" closeLabel="닫기" onOpenChange={outerChange}>
      <Select open={selectOpen} onOpenChange={innerChange} label="언어" placeholder="선택" dismissLabel="닫기" items={items} />
    </Sheet>
  );
  render(sheet(false));
  render(sheet(true));
  let handled: boolean | null | undefined;
  act(() => { handled = back.press(); });
  expect(handled).toBe(true);
  expect(innerChange).toHaveBeenCalledWith(false, expect.anything());
  expect(outerChange).not.toHaveBeenCalled();

  render(sheet(false));
  act(() => { handled = back.press(); });
  expect(handled).toBe(true);
  expect(outerChange).toHaveBeenCalledWith(false, expect.anything());
  // Refused: the owner kept it open, the press is still consumed and the sheet still presents.
  expect(portals()).toHaveLength(1);
});

it("takes no back press while inactive or while nothing is open", () => {
  const back = captureBack();
  render(<Sheet open={false} title="시트" closeLabel="닫기" />);
  expect(back.add).not.toHaveBeenCalled();
  render(<Sheet open title="시트" closeLabel="닫기" />, { active: false });
  expect(back.add).not.toHaveBeenCalled();
  expect(back.press()).toBeUndefined();
  render(<Sheet open title="시트" closeLabel="닫기" />, { active: true });
  expect(back.add).toHaveBeenCalledTimes(1);
});

it("gives overlays the region's insets and measures the keyboard against the region's window frame", () => {
  let probe: { insets: ReturnType<typeof useOverlaySafeAreaInsets>; keyboard: ReturnType<typeof useOverlayKeyboardViewport> } | undefined;
  // A surface's glide hears of the keyboard before the render that follows it, by the same inset.
  const glide = { current: { meet: vi.fn(() => 1) } };
  function Probe() {
    probe = { insets: useOverlaySafeAreaInsets(), keyboard: useOverlayKeyboardViewport(true, glide) };
    return null;
  }
  render(<Probe />);
  act(() => regionRoot().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 800, height: 450 } } }));
  expect(probe!.insets).toEqual(regionInsets);
  expect(probe!.keyboard.viewportHeight).toBe(450);
  // A docked 300pt keyboard starts at y 300 in the 600pt window; the region ends at 50 + 450 = 500.
  act(() => (Keyboard as unknown as { __emit(event: string, height: number): void }).__emit("keyboardDidShow", 300));
  expect(probe!.keyboard.keyboardInset).toBe(200);
  expect(glide.current.meet).toHaveBeenLastCalledWith({ inset: 200, docked: true }, expect.anything());
  act(() => (Keyboard as unknown as { __emit(event: string, height: number): void }).__emit("keyboardDidHide", 0));
});

it("a field in the region owns the keyboard: the ScreenLayout around the region stays put, its own screens avoid it", () => {
  const keyboard = Keyboard as unknown as { __emit(event: string, height?: number): void };
  const show = () => act(() => { keyboard.__emit("keyboardWillChangeFrame", 300); keyboard.__emit("keyboardDidShow", 300); });
  const hide = () => act(() => { keyboard.__emit("keyboardWillHide"); keyboard.__emit("keyboardDidHide"); });
  // The page's scroll-into-view asks React Native for the focused input on keyboardDidShow; none here.
  const textInput = TextInput as unknown as { State?: { currentlyFocusedInput(): object | null } };
  focusedField = null;
  textInput.State = { currentlyFocusedInput: () => focusedField };
  let insideAvoidance: boolean | undefined;
  function Probe() { insideAvoidance = useInsideKeyboardAvoidance(); return null; }
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">
        <ScreenLayout testID="page" title="초안" scroll="content" footer={<Text>고치기</Text>}>
          <OverlayRegion safeAreaInsets={regionInsets}><Probe /></OverlayRegion>
        </ScreenLayout>
      </HjmNativeProvider>,
      { createNodeMock: nodeMock },
    );
  });
  const lift = () => (StyleSheet.flatten(renderer!.root.findAll((node) => typeof node.type === "string" && node.props.testID === "page")[0]!.props.style) as { paddingBottom?: number }).paddingBottom;
  // Never, for the page's own keyboard either: it animates whatever commits next, a sheet the region opens included
  // (2026-12-17 Utilverse QA).
  const configureNext = vi.spyOn(LayoutAnimation, "configureNext");
  // The region is a viewport of its own, as the run screen's: its screens do not defer to the page's avoidance.
  expect(insideAvoidance).toBe(false);
  // A field of the page's own (the region claims nothing): the page lifts its footer by the overlap, 500 - 300.
  show();
  expect(lift()).toBe(200);
  hide();
  // A field inside the region takes focus (focus bubbles, portals included): the page leaves the keyboard to the region.
  focusRegionField(regionField);
  show();
  expect(lift()).toBeUndefined();
  hide();
  show();
  // Focus leaves the region (to the page's composer): the next keyboard frame lifts the page again.
  focusRegionField(null);
  show();
  expect(lift()).toBe(200);
  hide();
  // A region field removed while focused (a sheet closed on its save): React Native drops it from its record and no
  // blur event comes. The page's own field then raises a keyboard the page meets (2026-12-18 Utilverse QA round 19 다1).
  focusRegionField(regionField);
  show();
  expect(lift()).toBeUndefined();
  hide();
  act(() => { focusedField = null; });
  show();
  expect(lift()).toBe(200);
  hide();
  expect(configureNext).not.toHaveBeenCalled();
  configureNext.mockRestore();
  delete textInput.State;
});

it("a keyboard raised outside the region is the page's: the region's own screens leave it to the page's lift", () => {
  // 2026-12-17 Utilverse draft page: focus on the fix field under the preview lifted the page, and the mini-app's screen
  // in the region also padded its body by the keyboard it measured against the region's frame from before that lift.
  const keyboard = Keyboard as unknown as { __emit(event: string, height?: number): void };
  const show = () => act(() => { keyboard.__emit("keyboardWillChangeFrame", 300); keyboard.__emit("keyboardDidShow", 300); });
  const hide = () => act(() => { keyboard.__emit("keyboardWillHide"); keyboard.__emit("keyboardDidHide"); });
  const textInput = TextInput as unknown as { State?: { currentlyFocusedInput(): object | null } };
  focusedField = null;
  textInput.State = { currentlyFocusedInput: () => focusedField };
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">
        <ScreenLayout testID="page" title="초안" scroll="content" footer={<Text>고치기</Text>}>
          <OverlayRegion safeAreaInsets={regionInsets}>
            <ScreenLayout testID="app" title="미니앱" scroll="content"><Text>본문</Text></ScreenLayout>
          </OverlayRegion>
        </ScreenLayout>
      </HjmNativeProvider>,
      { createNodeMock: nodeMock },
    );
  });
  const lift = (testID: string) => (StyleSheet.flatten(renderer!.root.findAll((node) => typeof node.type === "string" && node.props.testID === testID)[0]!.props.style) as { paddingBottom?: number }).paddingBottom;
  // A field of the page's own: only the page lifts (500 - 300).
  show();
  expect(lift("page")).toBe(200);
  expect(lift("app")).toBeUndefined();
  hide();
  // A field of the region's: only the region's screen meets it.
  focusRegionField(regionField);
  show();
  expect(lift("page")).toBeUndefined();
  expect(lift("app")).toBe(200);
  hide();
  focusRegionField(null);
  // The keyboard's event before the region field's focus (iOS posts it before a text view begins editing): the region's
  // screen meets it once the region takes the keyboard.
  show();
  expect(lift("app")).toBeUndefined();
  focusRegionField(regionField);
  expect(lift("app")).toBe(200);
  hide();
  expect(lift("app")).toBeUndefined();
  // The region field removed while focused (no blur event): the page's own keyboard is the page's alone, and the next
  // region field still takes the keyboard when it is focused after the keyboard's event.
  act(() => { focusedField = null; });
  show();
  expect(lift("page")).toBe(200);
  expect(lift("app")).toBeUndefined();
  hide();
  const nextField = {};
  show();
  focusRegionField(nextField);
  expect(lift("page")).toBeUndefined();
  expect(lift("app")).toBe(200);
  hide();
  delete textInput.State;
});

it("a region with no avoiding layout around it meets every keyboard in its screens, as the window does", () => {
  const keyboard = Keyboard as unknown as { __emit(event: string, height?: number): void };
  const textInput = TextInput as unknown as { State?: { currentlyFocusedInput(): object | null } };
  focusedField = null;
  textInput.State = { currentlyFocusedInput: () => focusedField };
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">
        <OverlayRegion safeAreaInsets={regionInsets}>
          <ScreenLayout testID="app" title="미니앱" scroll="content"><Text>본문</Text></ScreenLayout>
        </OverlayRegion>
      </HjmNativeProvider>,
      { createNodeMock: nodeMock },
    );
  });
  act(() => { keyboard.__emit("keyboardWillChangeFrame", 300); keyboard.__emit("keyboardDidShow", 300); });
  const app = renderer!.root.findAll((node) => typeof node.type === "string" && node.props.testID === "app")[0]!;
  expect((StyleSheet.flatten(app.props.style) as { paddingBottom?: number }).paddingBottom).toBe(200);
  act(() => { keyboard.__emit("keyboardWillHide"); keyboard.__emit("keyboardDidHide"); });
  delete textInput.State;
});

it("a screen whose frame moves under a shown keyboard meets it again against the new frame", () => {
  // 2026-12-18 Utilverse QA round 17: the region's screen measured while the page around it still held its own lift
  // (frame shrunk to end at the keyboard's top), met no overlap, and kept its footer under the keyboard once the page
  // dropped that lift. The screen's layout change is what tells it the frame moved.
  const keyboard = Keyboard as unknown as { __emit(event: string, height?: number): void };
  const textInput = TextInput as unknown as { State?: { currentlyFocusedInput(): object | null } };
  focusedField = null;
  textInput.State = { currentlyFocusedInput: () => focusedField };
  let frameHeight = 250;
  const movingNode = () => ({ measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => callback(0, 50, 800, frameHeight) });
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">
        <ScreenLayout testID="app" title="미니앱" scroll="content"><Text>본문</Text></ScreenLayout>
      </HjmNativeProvider>,
      { createNodeMock: movingNode },
    );
  });
  const app = () => renderer!.root.findAll((node) => typeof node.type === "string" && node.props.testID === "app")[0]!;
  const lift = () => (StyleSheet.flatten(app().props.style) as { paddingBottom?: number }).paddingBottom;
  act(() => { keyboard.__emit("keyboardWillChangeFrame", 300); keyboard.__emit("keyboardDidShow", 300); });
  // 50 + 250 ends at the keyboard's top (600 - 300): nothing to meet yet.
  expect(lift()).toBeUndefined();
  frameHeight = 450;
  act(() => app().props.onLayout(layoutEvent()));
  expect(lift()).toBe(200);
  act(() => { keyboard.__emit("keyboardWillHide"); keyboard.__emit("keyboardDidHide"); });
  expect(lift()).toBeUndefined();
  // Without a shown keyboard a layout change measures nothing.
  act(() => app().props.onLayout(layoutEvent()));
  expect(lift()).toBeUndefined();
  delete textInput.State;
});
