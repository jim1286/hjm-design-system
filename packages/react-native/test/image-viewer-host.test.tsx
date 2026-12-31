import { createElement, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Image, Modal, Platform, StyleSheet, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";
import { Button, IconButton } from "../src/actions.js";
import { OverlayScopeProvider, type OverlayScope } from "../src/overlay-scope.js";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { ImageViewer, type ImageViewerImageRenderProps, type ImageViewerProps } from "../src/image-viewer.js";

vi.mock("react-native-reanimated", () => import("./reanimated.stub.js"));
vi.mock("react-native-gesture-handler", () => ({ GestureHandlerRootView: "GestureRoot" }));
vi.mock("react-native-zoom-toolkit", () => ({
  Gallery: (props: { data: unknown[]; renderItem: (item: unknown) => ReactNode; initialIndex: number }) =>
    createElement("Gallery", props, props.renderItem(props.data[props.initialIndex])),
}));
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; });
const base = {
  open: true, items: [{ id: "photo", uri: "file:///A.png", label: "결과 사진" }],
  onClose: () => undefined, safeAreaInsets: { top: 0, bottom: 0 },
  closeLabel: "닫기", previousLabel: "이전", nextLabel: "다음",
  loadingLabel: "불러오는 중", errorLabel: "표시 실패", retryLabel: "재시도",
} satisfies ImageViewerProps;
function render(props: Partial<ImageViewerProps> = {}) {
  act(() => {
    const element = <HjmNativeProvider><ImageViewer {...base} {...props} /></HjmNativeProvider>;
    if (tree) tree.update(element); else tree = create(element);
  });
}

it("keeps photo presentation black and exposes product photo actions", () => {
  render({ actions: <View testID="photo-report" /> });
  expect(tree!.root.findByProps({ testID: "photo-report" })).toBeDefined();
  expect(tree!.root.findAll(node => node.props.style?.backgroundColor === "#000000").length).toBeGreaterThan(0);
});

it("waits for the product display callback and delivers the host's item and viewport", () => {
  let host!: ImageViewerImageRenderProps;
  const notify = vi.fn();
  render({ onImageStatusChange: notify, renderImage: props => { host = props; return <View testID="expo-host" />; } });
  expect(tree!.root.findAllByType(Image)).toHaveLength(0);
  expect(host.item).toEqual(base.items[0]);
  expect(host.width).toBeGreaterThan(0);
  expect(host.height).toBeGreaterThan(0);
  expect(notify.mock.calls.map(([event]) => event.status)).toEqual(["loading"]);
  act(() => host.onReady());
  expect(notify.mock.calls.map(([event]) => event.status)).toEqual(["loading", "ready"]);
  expect(notify.mock.lastCall![0].item.uri).toBe("file:///A.png");
  act(() => host.onReady());
  expect(notify).toHaveBeenCalledTimes(2);
});

it("keeps failure terminal and ignores old display/error callbacks after retry", () => {
  let host!: ImageViewerImageRenderProps;
  const notify = vi.fn();
  render({ onImageStatusChange: notify, renderImage: props => { host = props; return <View />; } });
  const failed = host;
  act(() => { failed.onError(); failed.onReady(); });
  expect(notify.mock.calls.map(([event]) => event.status)).toEqual(["loading", "error"]);
  act(() => tree!.root.findAllByType(Button).find(node => node.props.children === "재시도")!.props.onPress());
  const replacement = host;
  act(() => { failed.onReady(); failed.onError(); });
  expect(notify.mock.calls.map(([event]) => event.status)).toEqual(["loading", "error", "loading"]);
  act(() => replacement.onReady());
  expect(notify.mock.calls.map(([event]) => event.status)).toEqual(["loading", "error", "loading", "ready"]);
});

it("rejects callbacks from replaced A→B→A sessions and from a closed viewer", () => {
  let host!: ImageViewerImageRenderProps;
  const notify = vi.fn();
  const renderImage = (props: ImageViewerImageRenderProps) => { host = props; return <View />; };
  render({ renderImage, onImageStatusChange: notify });
  const oldA = host;
  render({ renderImage, onImageStatusChange: notify, items: [{ ...base.items[0]!, uri: "file:///B.png" }] });
  const oldB = host;
  render({ renderImage, onImageStatusChange: notify });
  const newA = host;
  notify.mockClear();
  act(() => { oldA.onReady(); oldB.onError(); });
  expect(notify).not.toHaveBeenCalled();
  act(() => newA.onReady());
  expect(notify).toHaveBeenCalledExactlyOnceWith({ item: base.items[0], status: "ready" });
  render({ open: false, renderImage, onImageStatusChange: notify });
  notify.mockClear();
  act(() => { newA.onReady(); newA.onError(); });
  expect(notify).not.toHaveBeenCalled();
});

it("retains RN Image load semantics when no custom host is supplied", () => {
  const notify = vi.fn();
  render({ onImageStatusChange: notify });
  act(() => tree!.root.findByType(Image).props.onLoad());
  expect(notify.mock.calls.map(([event]) => event.status)).toEqual(["loading", "ready"]);
  act(() => tree!.root.findByType(Image).props.onError());
  expect(notify.mock.lastCall![0].status).toBe("error");
});

it("resets the session when collection IDs and URIs collide under delimiter joining", () => {
  let host!: ImageViewerImageRenderProps;
  const notify = vi.fn();
  const renderImage = (props: ImageViewerImageRenderProps) => { host = props; return <View />; };
  // Both collections previously had the same session key: a:x|b:y|c:z.
  const first = [{ id: "a", uri: "x|b:y", label: "A" }, { id: "c", uri: "z", label: "C" }];
  const second = [{ id: "a", uri: "x", label: "A" }, { id: "b:y|c", uri: "z", label: "C" }];
  render({ renderImage, onImageStatusChange: notify, items: first, initialIndex: 1 });
  const old = host;
  act(() => old.onReady());
  notify.mockClear();
  render({ renderImage, onImageStatusChange: notify, items: second, initialIndex: 1 });
  expect(notify).toHaveBeenCalledExactlyOnceWith({ item: second[1], status: "loading" });
  act(() => old.onError());
  expect(notify).toHaveBeenCalledTimes(1);
});

it("forwards product orientation and keeps controls and feedback inside asymmetric cutouts", () => {
  render({ items: [...base.items, { id: "second", uri: "file:///B.png", label: "두 번째" }], safeAreaInsets: { top: 0, bottom: 21, left: 59, right: 0 }, supportedOrientations: ["portrait", "landscape"] });
  const modal = tree!.root.findByType(Modal);
  expect(modal.props.presentationStyle).toBe("fullScreen");
  expect(modal.props.supportedOrientations).toEqual(["portrait", "landscape"]);
  const close = tree!.root.findAllByType(IconButton).find(node => node.props.label === "닫기")!;
  const next = tree!.root.findAllByType(IconButton).find(node => node.props.label === "다음")!;
  for (const node of [close, next]) {
    const style = StyleSheet.flatten(node.parent!.props.style);
    expect(style.paddingLeft - style.paddingRight).toBe(59);
    expect(style.paddingRight).toBeGreaterThan(0);
  }
  const feedback = tree!.root.find(node => node.props.pointerEvents === "box-none");
  const style = StyleSheet.flatten(feedback.props.style);
  expect(style.paddingLeft - style.paddingRight).toBe(59);
});

it("re-measures the image viewport after a rotation layout without using screen aspect ratios", () => {
  let host!: ImageViewerImageRenderProps;
  render({ renderImage: props => { host = props; return <View />; } });
  const layout = tree!.root.find(node => typeof node.props.onLayout === "function");
  act(() => layout.props.onLayout({ nativeEvent: { layout: { width: 874, height: 218 } } }));
  expect({ width: host.width, height: host.height }).toEqual({ width: 874, height: 218 });
  act(() => layout.props.onLayout({ nativeEvent: { layout: { width: 402, height: 590 } } }));
  expect({ width: host.width, height: host.height }).toEqual({ width: 402, height: 590 });
});

it("shows a centered loading icon without a visible loading sentence", () => {
  render({ renderImage: () => <View /> });
  expect(tree!.root.findAllByType(View).some(node => node.props.accessibilityRole === "progressbar" && node.props.accessibilityLabel === base.loadingLabel)).toBe(true);
  expect(tree!.root.findAllByType(Text).some(node => node.props.children === base.loadingLabel)).toBe(false);
});


it("pages with explicit accessible controls, shows position and removes navigation for a single photo", () => {
  const close = vi.fn();
  render({ onClose: close, items: [...base.items, { id: "second", uri: "file:///B.png", label: "두 번째" }] });
  const action = (label: string) => tree!.root.findAllByType(IconButton).find(node => node.props.label === label)!;
  expect(action("이전").props.disabled).toBe(true);
  expect(action("다음").props.disabled).toBe(false);
  act(() => action("다음").props.onPress());
  expect(action("이전").props.disabled).toBe(false);
  expect(action("다음").props.disabled).toBe(true);
  expect(tree!.root.findAllByType(Text).some(node => node.props.children === "2/2")).toBe(true);
  act(() => action("닫기").props.onPress());
  expect(close).toHaveBeenCalledTimes(1);
  render();
  expect(tree!.root.findAllByType(IconButton).map(node => node.props.label)).toEqual(["닫기"]);
});

// Zoom Toolkit 5.1.1 tells its index again whenever it is handed a new callback.
it("tells the product of the photo it opens at, then only of a change", () => {
  const onIndexChange = vi.fn();
  render({ onIndexChange, items: [...base.items, { id: "second", uri: "file:///B.png", label: "두 번째" }] });
  const page = (index: number) => act(() => { (tree!.root.findByType("Gallery" as never).props.onIndexChange as (index: number) => void)(index); });
  page(0); page(1); page(1); page(0);
  expect(onIndexChange.mock.calls).toEqual([[0], [1], [0]]);
});

it("tells the photo it starts over at when opened again or given other photos", () => {
  const onIndexChange = vi.fn();
  const items = [...base.items, { id: "second", uri: "file:///B.png", label: "두 번째" }];
  const next = () => act(() => tree!.root.findAllByType(IconButton).find(node => node.props.label === "다음")!.props.onPress());
  render({ onIndexChange, items });
  next();
  render({ onIndexChange, items: [...items, { id: "third", uri: "file:///C.png", label: "세 번째" }] });
  expect(onIndexChange.mock.calls).toEqual([[0], [1], [0]]);
  next();
  render({ onIndexChange, items, open: false });
  act(() => tree!.root.findAllByType(Modal).forEach(node => node.props.onDismiss?.()));
  render({ onIndexChange, items });
  expect(onIndexChange.mock.calls).toEqual([[0], [1], [0], [1], [0]]);
});

it("draws the caption in place of the name, or none, and keeps the name for a screen reader", () => {
  const copy = () => tree!.root.findAllByType(Text).map(node => node.props.children);
  render({ items: [{ ...base.items[0]!, caption: "바닷가에서" }] });
  expect(copy()).toContain("바닷가에서");
  render({ items: [{ ...base.items[0]!, caption: null }] });
  expect(copy()).not.toContain("결과 사진");
  expect(tree!.root.findAllByType(View).some(node => node.props.accessibilityLabel === "결과 사진" && node.props.accessibilityLiveRegion === "polite")).toBe(true);
});

// 2026-10-30 user request: pulling an unzoomed photo down closes the viewer like other photo viewers.
it("closes on a long or fast downward pull and springs back from a short or upward one", () => {
  const onClose = vi.fn();
  render({ onClose });
  const pull = tree!.root.findByType("Gallery" as never).props.onVerticalPull as
    (options: { translateY: number; released: boolean; velocityY: number }) => void;
  act(() => pull({ translateY: 60, released: false, velocityY: 0 }));
  act(() => pull({ translateY: 60, released: true, velocityY: 100 }));
  act(() => pull({ translateY: -300, released: true, velocityY: -2000 }));
  expect(onClose).not.toHaveBeenCalled();
  act(() => pull({ translateY: 200, released: true, velocityY: 0 }));
  act(() => pull({ translateY: 30, released: true, velocityY: 1500 }));
  expect(onClose).toHaveBeenCalledTimes(2);
});

// 2026-12-31: a reply from the viewer focuses the message field, which works only once the viewer's window is gone.
it("tells the owner once that its window is gone, and not when it was opened again meanwhile", () => {
  Platform.OS = "ios";
  try {
    const onDismissComplete = vi.fn();
    render({ onDismissComplete });
    render({ onDismissComplete, open: false });
    expect(onDismissComplete).not.toHaveBeenCalled();
    act(() => tree!.root.findByType(Modal).props.onDismiss());
    expect(onDismissComplete).toHaveBeenCalledExactlyOnceWith({});
    render({ onDismissComplete, open: true });
    render({ onDismissComplete, open: false });
    const closing = tree!.root.findByType(Modal);
    render({ onDismissComplete, open: true });
    act(() => closing.props.onDismiss());
    expect(tree!.root.findByType(Modal).props.visible).toBe(true);
    expect(onDismissComplete).toHaveBeenCalledTimes(1);
  } finally { Platform.OS = "android"; }
});

// 2026-12-23: unmounted at once, the viewer's window skipped its turn after a window opened from `actions`.
it("lowers its window before unmounting, reports nothing meanwhile, and starts the next open at initialIndex", () => {
  Platform.OS = "ios";
  try {
    const notify = vi.fn();
    const items = [...base.items, { id: "second", uri: "file:///B.png", label: "두 번째" }];
    render({ items });
    act(() => tree!.root.findByType(Modal).props.onShow({}));
    act(() => tree!.root.findAllByType(IconButton).find(node => node.props.label === "다음")!.props.onPress());
    // Owners empty the photos as they close.
    render({ items: [], open: false, onIndexChange: notify, onImageStatusChange: notify });
    const closing = tree!.root.findByType(Modal);
    expect(closing.props.visible).toBe(false);
    // Opened again before the window has gone, it waits for it.
    render({ items });
    expect(tree!.root.findByType(Modal).props.visible).toBe(false);
    act(() => closing.props.onDismiss());
    expect(tree!.root.findByType(Modal).props.visible).toBe(true);
    expect(tree!.root.findAllByType(Text).some(node => node.props.children === "1/2")).toBe(true);
    expect(notify).not.toHaveBeenCalled();
    render({ open: false });
    act(() => tree!.root.findByType(Modal).props.onDismiss());
    expect(tree!.root.findAllByType(Modal)).toHaveLength(0);
  } finally { Platform.OS = "android"; }
});

it("waits for a window opened from its actions when the screen leaves", async () => {
  Platform.OS = "ios";
  vi.useFakeTimers();
  try {
    let scope: OverlayScope = { active: true, id: "photo" };
    const useScope = () => scope;
    const actions = <Dialog open onOpenChange={() => undefined} title="신고" closeLabel="창 닫기" />;
    const ui = (open: boolean) => <OverlayScopeProvider useScope={useScope}><HjmNativeProvider reducedMotion>
      <ImageViewer {...base} open={open} actions={actions} /></HjmNativeProvider></OverlayScopeProvider>;
    const shown = () => tree!.root.findAllByType(Modal).filter(node => node.props.visible);
    act(() => { tree = create(ui(true)); });
    act(() => shown()[0]!.props.onShow({}));
    act(() => shown()[1]!.props.onShow({}));
    const inner = shown()[1]!.props.onDismiss as () => void;
    scope = { active: false, id: "photo" };
    act(() => tree!.update(ui(false)));
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(shown()).toHaveLength(1);
    act(() => inner());
    expect(shown()).toHaveLength(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(tree!.root.findAllByType(Modal)).toHaveLength(0);
  } finally { vi.useRealTimers(); Platform.OS = "android"; }
});

it("takes a question opened from its actions down first when its owner closes the viewer", async () => {
  Platform.OS = "ios";
  vi.useFakeTimers();
  try {
    const question = (open: boolean) => <AlertDialog open={open} onOpenChange={() => undefined} request={{ mode: "confirm", title: "삭제할까요",
      description: "되돌릴 수 없어요", confirmLabel: "삭제", cancelLabel: "취소" }} />;
    const shown = () => tree!.root.findAllByType(Modal).filter(node => node.props.visible);
    render({ actions: question(true) });
    act(() => shown()[0]!.props.onShow({}));
    act(() => shown()[1]!.props.onShow({}));
    const inner = shown()[1]!.props.onDismiss as () => void;
    render({ open: false, actions: question(true) });
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(shown()).toHaveLength(1);
    // The closing viewer still draws what its owner says about the question.
    render({ open: false, actions: question(false) });
    expect(tree!.root.findByType(AlertDialog).props.open).toBe(false);
    act(() => inner());
    expect(shown()).toHaveLength(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(tree!.root.findAllByType(Modal)).toHaveLength(0);
  } finally { vi.useRealTimers(); Platform.OS = "android"; }
});

it("does not stay up when the question inside never reports that it is gone", async () => {
  Platform.OS = "ios";
  vi.useFakeTimers();
  try {
    const actions = <Dialog open onOpenChange={() => undefined} title="신고" closeLabel="창 닫기" />;
    const shown = () => tree!.root.findAllByType(Modal).filter(node => node.props.visible);
    render({ actions });
    act(() => shown()[0]!.props.onShow({}));
    act(() => shown()[1]!.props.onShow({}));
    render({ open: false, actions });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(shown()).toHaveLength(0);
  } finally { vi.useRealTimers(); Platform.OS = "android"; }
});
