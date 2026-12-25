import { createElement, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Platform } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { ImageViewer } from "../src/image-viewer.js";
import { CircularPhotoCropper } from "../src/internal/circular-photo-cropper.js";

// The photo surfaces force a dark black scope but keep the product's dark roles (2026-12-07: a product scope's white
// primary showed HJM's default blue on the cropper's confirm button because the nested provider replaced the palette).
const { seen, chain } = vi.hoisted(() => {
  // Gesture.Pan().onStart()...: every member call returns the same chainable stand-in.
  const chain: object = new Proxy(() => chain, { get: () => () => chain });
  return { seen: [] as Array<{ primary: string; onPrimary: string; bg: string }>, chain };
});
function Probe() {
  const { palette } = useHjmNativeTheme();
  seen.push({ primary: palette.theme.primary, onPrimary: palette.theme.onPrimary, bg: palette.theme.bg });
  return null;
}
vi.mock("react-native-reanimated", () => import("./reanimated.stub.js"));
vi.mock("react-native-gesture-handler", () => ({ GestureHandlerRootView: "GestureRoot", Gesture: chain, GestureDetector: "GestureDetector" }));
vi.mock("react-native-zoom-toolkit", () => ({
  Gallery: (props: { data: unknown[]; renderItem: (item: unknown) => ReactNode; initialIndex: number }) =>
    createElement("Gallery", props, props.renderItem(props.data[props.initialIndex])),
}));
vi.mock("../src/actions.js", async original => {
  const { useHjmNativeTheme: theme } = await import("../src/provider.js");
  return {
    ...await original<typeof import("../src/actions.js")>(),
    Button: () => {
      const { palette } = theme();
      seen.push({ primary: palette.theme.primary, onPrimary: palette.theme.onPrimary, bg: palette.theme.bg });
      return null;
    },
  };
});
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; seen.length = 0; });
const product = { dark: { primary: "#ffffff", onPrimary: "#000000" } };
const expected = { primary: "#ffffff", onPrimary: "#000000", bg: "#000000" };

it("keeps the product's dark roles on the circular cropper's actions", () => {
  act(() => {
    tree = create(<HjmNativeProvider theme="light" brandPalette={product}>
      <CircularPhotoCropper open source={{ uri: "file:///a.jpg", width: 800, height: 600 }} title="사진 맞추기"
        confirmLabel="바꾸기" cancelLabel="취소" safeAreaInsets={{ top: 0, bottom: 0 }} onCancel={() => undefined} onConfirm={() => undefined} />
    </HjmNativeProvider>);
  });
  expect(seen.length).toBeGreaterThan(0);
  for (const roles of seen) expect(roles).toEqual(expected);
});

it("keeps the product's dark roles in the photo viewer's product slot", () => {
  act(() => {
    tree = create(<HjmNativeProvider theme="light" brandPalette={product}>
      <ImageViewer open items={[{ id: "photo", uri: "file:///A.png", label: "사진" }]} onClose={() => undefined}
        safeAreaInsets={{ top: 0, bottom: 0 }} closeLabel="닫기" previousLabel="이전" nextLabel="다음"
        loadingLabel="불러오는 중" errorLabel="표시 실패" retryLabel="재시도" actions={<Probe />} />
    </HjmNativeProvider>);
  });
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.at(-1)).toEqual(expected);
});

// The black runs under the status bar and an Android window keeps the app's dark glyphs (2026-12-25 Spint).
it("shows light status bar glyphs only while a photo surface is up", () => {
  const glyphs = () => tree!.root.findAll(node => (node.type as unknown) === "StatusBar").map(node => node.props.barStyle);
  const surfaces = (open: boolean) => <HjmNativeProvider theme="light">
    <CircularPhotoCropper open={open} source={{ uri: "file:///a.jpg", width: 800, height: 600 }} title="사진 맞추기"
      confirmLabel="바꾸기" cancelLabel="취소" safeAreaInsets={{ top: 0, bottom: 0 }} onCancel={() => undefined} onConfirm={() => undefined} />
    <ImageViewer open={open} items={[{ id: "photo", uri: "file:///A.png", label: "사진" }]} onClose={() => undefined}
      safeAreaInsets={{ top: 0, bottom: 0 }} closeLabel="닫기" previousLabel="이전" nextLabel="다음"
      loadingLabel="불러오는 중" errorLabel="표시 실패" retryLabel="재시도" />
  </HjmNativeProvider>;
  act(() => { tree = create(surfaces(false)); });
  expect(glyphs()).toEqual([]);
  act(() => tree!.update(surfaces(true)));
  expect(glyphs()).toEqual(["light-content", "light-content"]);
});

// React Native's iOS Modal keeps the bar it finds as it presents until JS changes the style again (2026-12-25 Spint, iPhone).
it("sets the glyphs on iOS only while the window stands", () => {
  const os = Platform.OS;
  Object.defineProperty(Platform, "OS", { configurable: true, value: "ios" });
  try {
    const glyphs = () => tree!.root.findAll(node => (node.type as unknown) === "StatusBar").map(node => node.props.barStyle);
    const modal = () => tree!.root.find(node => (node.type as unknown) === "Modal");
    const viewer = (open: boolean) => <HjmNativeProvider theme="light">
      <ImageViewer open={open} items={[{ id: "photo", uri: "file:///A.png", label: "사진" }]} onClose={() => undefined}
        safeAreaInsets={{ top: 0, bottom: 0 }} closeLabel="닫기" previousLabel="이전" nextLabel="다음"
        loadingLabel="불러오는 중" errorLabel="표시 실패" retryLabel="재시도" />
    </HjmNativeProvider>;
    act(() => { tree = create(viewer(true)); });
    expect(glyphs()).toEqual([]);
    act(() => modal().props.onOrientationChange({ nativeEvent: { orientation: "portrait" } }));
    expect(glyphs()).toEqual(["light-content"]);
    act(() => tree!.update(viewer(false)));
    expect(glyphs()).toEqual([]);
  } finally {
    Object.defineProperty(Platform, "OS", { configurable: true, value: os });
  }
});
