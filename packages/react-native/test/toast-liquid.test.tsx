import { StrictMode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, AppState, View, type AppStateStatus } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastRegion, useToastRegion, type ToastRegionController } from "../src/feedback.js";
import { HjmNativeProvider } from "../src/provider.js";
import { createLiquidToastPresentation } from "../src/toast-liquid.js";
import { defineHjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { flatProduct, roundProduct } from "./fixtures/product-profile.js";
import { shadow } from "@hjmds/design-contracts/foundations";
import { withAlpha } from "@hjmds/design-contracts/colors";

// Explicit completion controls exercise canceled/stale UI-thread callbacks without claiming device motion proof.
const animations = vi.hoisted(() => ({ callbacks: [] as ((finished: boolean) => void)[] }));
vi.mock("react-native-worklets", () => ({ scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args) }));
vi.mock("react-native-reanimated", async () => {
  const { useRef } = await import("react");
  const { View } = await import("react-native");
  return { default: { View }, cancelAnimation: () => {},
    useSharedValue: (value: number) => useRef({ value }).current,
    useDerivedValue: (fn: () => unknown) => ({ get value() { return fn(); } }),
    useAnimatedStyle: (fn: () => unknown) => fn(), interpolateColor: () => "#ffffff",
    withDelay: (_ms: number, value: number) => value,
    withSpring: (value: number, _config: unknown, callback?: (done: boolean) => void) => { if (callback) animations.callbacks.push(callback); return value; },
  };
});
vi.mock("@shopify/react-native-skia", async () => {
  const { View } = await import("react-native");
  return { Canvas: View, Group: View, Paint: View, Blur: View, ColorMatrix: View, RoundedRect: View, Shadow: View };
});

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
let controller: ToastRegionController;
function Capture() { controller = useToastRegion(); return null; }
const adapter = createLiquidToastPresentation();
function root(occluded = false) { return <HjmNativeProvider theme="light"><ToastRegion placement="top" presentationAdapter={adapter} occluded={occluded}><Capture /></ToastRegion></HjmNativeProvider>; }
async function mount() { await act(async () => { renderer = create(root()); }); }
const message = (id: string) => ({ id, description: id, closeLabel: `닫기 ${id}`, presentation: "liquid" as const });
function measure() {
  const views = renderer!.root.findAllByType(View).filter(n => n.props.onLayout && !n.props.accessibilityLabel);
  const body = views[views.length - 1]!;
  act(() => body.props.onLayout({ nativeEvent: { layout: { height: 112, width: 396, x: 0, y: 0 } } }));
}
function completeMotion() { const queue = animations.callbacks.splice(0); act(() => queue.forEach(fn => fn(true))); }
afterEach(() => { if (renderer) act(() => renderer!.unmount()); renderer = undefined; animations.callbacks = []; vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Native Liquid Toast lifecycle", () => {
  it("holds the readable duration through entrance and ignores obsolete callbacks after FIFO promotion", async () => {
    vi.useFakeTimers(); await mount(); const a = vi.fn(), b = vi.fn();
    act(() => { controller.publish({ ...message("a"), onDismiss: a }); controller.publish({ ...message("b"), onDismiss: b }); });
    measure(); act(() => { vi.advanceTimersByTime(6000); }); expect(a).not.toHaveBeenCalled();
    completeMotion(); act(() => { vi.advanceTimersByTime(3000); });
    act(() => { controller.publish({ ...message("a"), description: "생성 완료", onDismiss: a }); });
    act(() => { vi.advanceTimersByTime(2000); }); expect(a).not.toHaveBeenCalled();
    const oldExit = animations.callbacks.slice(); completeMotion();
    expect(a).toHaveBeenCalledExactlyOnceWith("timeout");
    act(() => oldExit.forEach(fn => fn(true))); expect(b).not.toHaveBeenCalled();
  });

  it("settles a closing animation while backgrounded and does not start the next timer there", async () => {
    vi.useFakeTimers(); let stateListener: (state: AppStateStatus) => void = () => {};
    vi.spyOn(AppState, "addEventListener").mockImplementation((_event, listener) => { stateListener = listener; return { remove() {} }; });
    await mount(); const a = vi.fn(), b = vi.fn();
    act(() => { controller.publish({ ...message("a"), onDismiss: a }); controller.publish({ ...message("b"), onDismiss: b }); });
    measure(); completeMotion(); act(() => { controller.dismiss("a", "close-action"); });
    act(() => stateListener("background")); expect(a).toHaveBeenCalledExactlyOnceWith("close-action");
    act(() => { vi.advanceTimersByTime(20000); }); expect(b).not.toHaveBeenCalled();
    act(() => stateListener("active")); act(() => { vi.advanceTimersByTime(5000); }); completeMotion();
    expect(b).toHaveBeenCalledExactlyOnceWith("timeout");
  });

  it("does not release a modal pause when entry completes", async () => {
    vi.useFakeTimers(); await mount(); const dismiss = vi.fn();
    act(() => { controller.publish({ ...message("a"), onDismiss: dismiss }); }); measure();
    act(() => renderer!.update(root(true))); completeMotion();
    act(() => { vi.advanceTimersByTime(10000); }); expect(dismiss).not.toHaveBeenCalled();
    act(() => renderer!.update(root(false))); act(() => { vi.advanceTimersByTime(5000); }); completeMotion();
    expect(dismiss).toHaveBeenCalledExactlyOnceWith("timeout");
  });

  it("uses standard accessible controls for a screen reader and executes action only once", async () => {
    vi.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    await mount(); const action = vi.fn(), dismiss = vi.fn();
    await act(async () => { controller.publish({ ...message("a"), action: { label: "열기", onAction: action }, onDismiss: dismiss }); });
    const control = renderer!.root.findAll(n => n.props.accessibilityLabel === "열기" && typeof n.props.onPress === "function").at(-1)!;
    act(() => { control.props.onPress(); control.props.onPress(); });
    expect(action).toHaveBeenCalledOnce(); expect(dismiss).toHaveBeenCalledExactlyOnceWith("action");
    expect(animations.callbacks).toHaveLength(0);
  });

  it("rejects incompatible placement and accepts liquid hints without an adapter", () => {
    expect(() => act(() => { create(<HjmNativeProvider><ToastRegion presentationAdapter={adapter} /></HjmNativeProvider>); })).toThrow(/top placement/);
    act(() => { renderer = create(<HjmNativeProvider><ToastRegion defaultToasts={[message("fallback")]} /></HjmNativeProvider>); });
    expect(renderer!.root.findAll(n => n.props.accessibilityLabel === "fallback").length).toBeGreaterThan(0);
  });
});

it("draws liquid chrome once, keeping the accessible RN body transparent", async () => {
  await mount(); await act(async () => { controller.publish(message('single-surface')); }); measure();
  const body = renderer!.root.findAll(node => Array.isArray(node.props.style) && node.props.style.some((style: { minHeight?: number } | undefined) => style?.minHeight === 74))[0];
  expect(body).toBeDefined();
  expect(body!.props.style[0]).toMatchObject({backgroundColor:'transparent',borderWidth:0,shadowOpacity:0});
});


it("preserves a region through Strict Effects replay and disposes only on real unmount", async () => {
  const dismissed = vi.fn();
  await act(async () => {
    renderer = create(<StrictMode><HjmNativeProvider><ToastRegion
      defaultToasts={[{ ...message("initial"), durationMs: null, onDismiss: dismissed }]}
    ><Capture /></ToastRegion></HjmNativeProvider></StrictMode>);
  });
  expect(dismissed).not.toHaveBeenCalled();
  act(() => { controller.publish({ ...message("next"), durationMs: null }); });
  expect(dismissed).not.toHaveBeenCalled();
  await act(async () => { renderer!.unmount(); });
  renderer = undefined;
  expect(dismissed).toHaveBeenCalledExactlyOnceWith("interrupted");
});


it.each(["light", "dark"] as const)("retains the settled card fill alongside its shadow in %s theme", async (theme) => {
  await act(async () => { renderer = create(<HjmNativeProvider theme={theme}><ToastRegion placement="top" presentationAdapter={adapter}><Capture /></ToastRegion></HjmNativeProvider>); });
  await act(async () => { controller.publish(message("visible-surface")); });
  measure(); completeMotion();
  // Skia shadowOnly excludes the input shape. This must stay false even after the goo layer disappears.
  const shadows = renderer!.root.findAll(node => node.props.dx === 0 && typeof node.props.blur === "number");
  expect(shadows.length).toBeGreaterThan(0);
  for (const shadow of shadows) {
    expect(shadow.props.shadowOnly).not.toBe(true);
    expect(shadow.parent?.props.color).toBeTruthy();
  }
});

it.each(["light", "dark"] as const)("updates liquid shape/depth through profiles without replaying or replacing the %s toast", async theme => {
  const custom = defineHjmDesignProfile({ tokens: { radius: { lg: 48 }, shadow: { raised: { color: "#123456", opacity: 0.24, radius: 24, offsetY: -80 } } } });
  const onAction = vi.fn(), onDismiss = vi.fn();
  const profiles = [undefined, roundProduct, flatProduct, custom];
  const render = (designProfile = profiles[0]) => <HjmNativeProvider theme={theme} reducedMotion={false} {...(designProfile ? { designProfile } : {})}>
    <ToastRegion placement="top" presentationAdapter={adapter}><Capture /></ToastRegion>
  </HjmNativeProvider>;
  await act(async () => { renderer = create(render()); });
  await act(async () => { controller.publish({ ...message("same-entry"), durationMs: null, action: { label: "열기", onAction }, onDismiss }); });
  measure(); completeMotion();
  for (const profile of profiles) {
    act(() => { renderer!.update(render(profile)); });
    const shadowNode = renderer!.root.findAll(node => node.props.dx === 0 && typeof node.props.blur === "number").at(-1)!;
    const token = profile?.tokens.shadow.raised ?? shadow.raised;
    expect(shadowNode.props).toMatchObject({ dy: token.offsetY, blur: token.radius / 2, color: withAlpha(token.color, token.opacity) });
    let card = shadowNode.parent!;
    while (card && !card.props.r) card = card.parent!;
    expect(card.props.r.value).toBe(profile?.tokens.radius.xl ?? 24);
    const content = renderer!.root.findAll(node => Array.isArray(node.props.style) && node.props.style.some((style: { minHeight?: number } | undefined) => style?.minHeight === 74))[0]!;
    expect(content.props.style[0]).toMatchObject({ borderRadius: profile?.tokens.radius.xl ?? 24, backgroundColor: "transparent", shadowOpacity: 0 });
    const canvas = renderer!.root.findAll(node => node.props.pointerEvents === "none" && node.props.accessibilityElementsHidden && node.props.style?.position === "absolute").at(-1)!;
    // Verify paint bounds in canvas coordinates, including an upward custom shadow.
    const paintGroup = canvas.children.find(child => typeof child !== "string" && Array.isArray(child.props.transform));
    expect(paintGroup).toBeDefined();
    if (!paintGroup || typeof paintGroup === "string") throw new Error("Missing liquid paint group");
    const translateY = paintGroup.props.transform.find((value: { translateY?: number }) => value.translateY !== undefined)?.translateY ?? 0;
    const top = translateY + card.props.y.value + token.offsetY - token.radius / 2 * 3;
    const bottom = translateY + card.props.y.value + card.props.height.value + token.offsetY + token.radius / 2 * 3;
    expect(top).toBeGreaterThanOrEqual(0); expect(bottom).toBeLessThanOrEqual(canvas.props.style.height);
    expect(onAction).not.toHaveBeenCalled(); expect(onDismiss).not.toHaveBeenCalled();
    expect(animations.callbacks).toHaveLength(0);
    expect(renderer!.root.findAll(node => node.props.snapshot?.descriptor.id === "same-entry").length).toBeGreaterThan(0);
  }
  const action = renderer!.root.findAll(node => node.props.accessibilityLabel === "열기" && typeof node.props.onPress === "function").at(-1)!;
  act(() => action.props.onPress()); completeMotion();
  expect(onAction).toHaveBeenCalledOnce(); expect(onDismiss).toHaveBeenCalledExactlyOnceWith("action");
});

it("opens liquid cards once and suppresses card activation after a claimed swipe", async () => {
  await mount(); const onPress = vi.fn(), onDismiss = vi.fn();
  act(() => { controller.publish({ ...message("tap"), press: { accessibilityLabel: "결과 열기", onPress }, onDismiss }); });
  measure(); completeMotion();
  const press = renderer!.root.findAll(node => node.props.accessibilityLabel === "결과 열기" && typeof node.props.onPress === "function").at(-1)!;
  act(() => { press.props.onPress(); press.props.onPress(); }); completeMotion();
  expect(onPress).toHaveBeenCalledOnce(); expect(onDismiss).toHaveBeenCalledExactlyOnceWith("press");
  onPress.mockClear(); onDismiss.mockClear();
  act(() => { controller.publish({ ...message("swipe"), press: { accessibilityLabel: "결과 열기", onPress }, onDismiss }); });
  measure(); completeMotion();
  const stalePress = renderer!.root.findAll(node => node.props.accessibilityLabel === "결과 열기" && typeof node.props.onPress === "function").at(-1)!;
  const pan = renderer!.root.findAll(node => typeof node.props.onMoveShouldSetResponder === "function").at(-1)!;
  expect(pan.props.onMoveShouldSetResponder({}, { dx: 1, dy: -20 })).toBe(true);
  act(() => {
    pan.props.onResponderGrant();
    pan.props.onResponderMove({}, { dy: -80 });
    pan.props.onResponderRelease({}, { dy: -80, vy: -1 });
    stalePress.props.onPress();
  });
  completeMotion();
  expect(onPress).not.toHaveBeenCalled(); expect(onDismiss).toHaveBeenCalledExactlyOnceWith("swipe");
});
