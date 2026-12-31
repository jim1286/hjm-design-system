import { Activity, Fragment, StrictMode, Suspense, startTransition, use, useEffect, useState } from "react";
import { Text } from "react-native";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";
import type { ToastDescriptor } from "@hjmds/design-contracts/components/toast";
import { Toast, ToastRegion, useToastRegion, type ToastRegionController } from "../src/feedback.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined, controller: ToastRegionController;
function Capture() { controller = useToastRegion(); return null; }
afterEach(() => { if (renderer) act(() => renderer!.unmount()); renderer = undefined; });
const message = (overrides: Partial<ToastDescriptor> = {}): ToastDescriptor => ({ id: "reply", description: "답장이 도착했어요", closeLabel: "알림 닫기", ...overrides });
function control(label: string) {
  return renderer!.root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === "function").at(-1)!;
}

it.each(["single", "region"])("activates %s card once and keeps explicit action independent", kind => {
  const onPress = vi.fn(), onAction = vi.fn(), onDismiss = vi.fn();
  const descriptor = message({ press: { accessibilityLabel: "답장 열기", onPress }, action: { label: "읽음 표시", onAction, dismissOnAction: false }, onDismiss });
  act(() => { renderer = create(<HjmNativeProvider reducedMotion>{kind === "single" ? <Toast descriptor={descriptor} /> : <ToastRegion defaultToasts={[descriptor]}><Capture /></ToastRegion>}</HjmNativeProvider>); });
  const press = control("답장 열기"), action = control("읽음 표시");
  expect(press.props.accessibilityRole).toBe("button");
  expect(press.props.accessibilityHint).toBe(descriptor.description);
  // Sibling targets, never a Pressable around the action or close button.
  expect(press.findAll(node => node.props.accessibilityLabel === "읽음 표시")).toHaveLength(0);
  act(() => { action.props.onPress(); });
  expect(onAction).toHaveBeenCalledOnce(); expect(onPress).not.toHaveBeenCalled(); expect(onDismiss).not.toHaveBeenCalled();
  act(() => { press.props.onPress(); press.props.onPress(); });
  expect(onPress).toHaveBeenCalledOnce(); expect(onDismiss).toHaveBeenCalledExactlyOnceWith("press");
});

it("preserves a press callback through controlled collection updates and close stays independent", () => {
  const onPress = vi.fn(), onChange = vi.fn(), onDismiss = vi.fn();
  const descriptor = message({ press: { accessibilityLabel: "답장 열기", onPress }, onDismiss });
  act(() => { renderer = create(<HjmNativeProvider reducedMotion><ToastRegion toasts={[descriptor]} onToastsChange={onChange}><Capture /></ToastRegion></HjmNativeProvider>); });
  act(() => { controller.publish(message({ id: "next" })); });
  expect(onChange.mock.calls.at(-1)?.[0][0].press.onPress).toBe(onPress);
  act(() => control("알림 닫기").props.onPress());
  expect(onPress).not.toHaveBeenCalled(); expect(onDismiss).toHaveBeenCalledExactlyOnceWith("close-action");
});

it("pauses while the card is focused and leaves passive cards unchanged", () => {
  act(() => { renderer = create(<HjmNativeProvider reducedMotion><ToastRegion><Capture /></ToastRegion></HjmNativeProvider>); });
  act(() => { controller.publish(message({ durationMs: 3000, press: { accessibilityLabel: "답장 열기", onPress() {} } })); });
  act(() => control("답장 열기").props.onFocus());
  const snapshot = renderer!.root.findAll(node => node.props.snapshot?.descriptor.id === "reply")[0]!.props.snapshot;
  expect(snapshot.timer.pausedBy).toContain("focus");
  act(() => control("답장 열기").props.onBlur());
  act(() => { controller.dismiss("reply"); controller.publish(message({ id: "passive" })); });
  expect(renderer!.root.findAll(node => node.props.accessibilityLabel === "답장 열기")).toHaveLength(0);
});

it("keeps a standalone toast active across StrictMode effect replay", async () => {
  const onPress = vi.fn(), onDismiss = vi.fn();
  await act(async () => { renderer = create(<StrictMode><HjmNativeProvider reducedMotion><Toast descriptor={message({ press: { accessibilityLabel: "Open", onPress }, onDismiss })} /></HjmNativeProvider></StrictMode>); });
  expect(onDismiss).not.toHaveBeenCalled();
  act(() => control("Open").props.onPress());
  expect(onPress).toHaveBeenCalledOnce();
  expect(onDismiss).toHaveBeenCalledExactlyOnceWith("press");
});

it("preserves elapsed visible time when a standalone toast is paused", async () => {
  vi.useFakeTimers();
  try {
    const onDismiss = vi.fn();
    await act(async () => { renderer = create(<HjmNativeProvider reducedMotion><Toast descriptor={message({ durationMs: 3000, onDismiss })} /></HjmNativeProvider>); });
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    act(() => control("알림 닫기").props.onFocus());
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => control("알림 닫기").props.onBlur());
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(onDismiss).toHaveBeenCalledExactlyOnceWith("timeout");
  } finally { vi.useRealTimers(); }
});

// 2026-12-08: a consumer that listed useToastRegion() as a dependency reloaded in a loop because each region render
// handed out a new controller object.
it("keeps the region controller identity across region renders", () => {
  const seen: ToastRegionController[] = [];
  function Record() { seen.push(useToastRegion()); return null; }
  act(() => { renderer = create(<HjmNativeProvider reducedMotion><ToastRegion><Record /></ToastRegion></HjmNativeProvider>); });
  act(() => { seen[0]!.publish(message()); });
  act(() => renderer!.update(<HjmNativeProvider reducedMotion><ToastRegion keyboardOffset={8}><Record /></ToastRegion></HjmNativeProvider>));
  expect(seen.length).toBeGreaterThan(1);
  expect(new Set(seen).size).toBe(1);
});

// 2026-12-24 review: hidden, the region disposed of its store as if unmounted. Shown again it threw, and begun anew it
// took the product's other toasts out of its list.
const settled = () => act(async () => { await Promise.resolve(); });
const shown = (text: string) => renderer!.root.findAll(node => node.props.children === text).length > 0;
const stays = (id: string, more: Partial<ToastDescriptor> = {}) => message({ id, description: id, durationMs: null, ...more });
let held: readonly ToastDescriptor[] = [], pass: (next: readonly ToastDescriptor[]) => void;
/** A product that keeps the list itself, and a region it can hide or take away. */
function Product({ start, region, motion }: { start: readonly ToastDescriptor[]; region: "visible" | "hidden" | "gone"; motion?: boolean }) {
  const [toasts, setToasts] = useState(start);
  held = toasts; pass = setToasts;
  return <HjmNativeProvider reducedMotion={!motion}><Activity mode={region === "hidden" ? "hidden" : "visible"}>
    {region === "gone" ? null : <ToastRegion toasts={toasts} onToastsChange={setToasts}><Capture /></ToastRegion>}
  </Activity></HjmNativeProvider>;
}
const ids = () => held.map(({ id }) => id);

it("keeps its own toasts through a hidden Activity", async () => {
  const onDismiss = vi.fn();
  const ui = (mode: "visible" | "hidden") => <HjmNativeProvider reducedMotion><Activity mode={mode}><ToastRegion><Capture /></ToastRegion></Activity></HjmNativeProvider>;
  await act(async () => { renderer = create(ui("visible")); });
  await act(async () => { controller.publish(message({ onDismiss })); });
  await act(async () => { renderer!.update(ui("hidden")); });
  await settled();
  expect(onDismiss).not.toHaveBeenCalled();
  await act(async () => { renderer!.update(ui("visible")); });
  expect(shown("답장이 도착했어요")).toBe(true);
  await act(async () => { controller.dismiss("reply"); });
  await act(async () => { controller.publish(message({ id: "next", description: "다시 왔어요" })); });
  expect(onDismiss.mock.calls).toEqual([["programmatic"]]);
  expect(shown("다시 왔어요")).toBe(true);
});

it.each([false, true])("goes on from the product's list while hidden (StrictMode %s)", async strict => {
  const Mode = strict ? StrictMode : Fragment, onDismiss = vi.fn();
  const start = [stays("keep"), stays("saving", { onDismiss })];
  const ui = (region: "visible" | "hidden") => <Mode><Product start={start} region={region} /></Mode>;
  await act(async () => { renderer = create(ui("visible")); });
  await act(async () => { renderer!.update(ui("hidden")); });
  await settled();
  // In one go: what the first call told the product has not come back yet.
  await act(async () => {
    controller.publish(stays("done"));
    expect(controller.dismiss("saving")).toBe(true);
    controller.publish(stays("last"));
  });
  expect(ids()).toEqual(["keep", "done", "last"]);
  expect(onDismiss.mock.calls).toEqual([["programmatic"]]);
  await act(async () => { pass(held.filter(({ id }) => id !== "keep")); });
  await act(async () => { controller.publish(stays("more")); });
  expect(ids()).toEqual(["done", "last", "more"]);
  await act(async () => { renderer!.update(ui("visible")); });
  expect(ids()).toEqual(["done", "last", "more"]);
  expect(shown("done")).toBe(true);
  expect(onDismiss).toHaveBeenCalledOnce();
});

it.each(["hidden", "gone"] as const)("lets an answered toast go for its own reason when the region is %s during its exit", async region => {
  const onDismiss = vi.fn();
  const start = [stays("ask", { action: { label: "보기", onAction() {} }, onDismiss }), stays("keep")];
  await act(async () => { renderer = create(<Product start={start} region="visible" motion />); });
  await act(async () => { control("보기").props.onPress(); });
  await act(async () => { renderer!.update(<Product start={start} region={region} motion />); });
  await settled();
  expect(ids()).toEqual(["keep"]);
  expect(onDismiss.mock.calls).toEqual([["action"]]);
  await act(async () => { renderer!.update(<Product start={start} region="visible" motion />); });
  expect([shown("ask"), shown("keep")]).toEqual([false, true]);
});

// 2026-12-24 review: what the product had taken out while the region was hidden was still closing. It kept its id, and its
// place, from the toast published next.
it.each([{ maxVisible: 3 }, { maxVisible: 1, maxQueued: 0 }])("publishes the id the product took out while the region was hidden (%o)", async limits => {
  let list: readonly ToastDescriptor[] = [], pass: (next: readonly ToastDescriptor[]) => void = () => {};
  function Page({ hidden }: { hidden: boolean }) {
    const [toasts, setToasts] = useState<readonly ToastDescriptor[]>([stays("job")]);
    list = toasts; pass = setToasts;
    return <HjmNativeProvider reducedMotion={false}><Activity mode={hidden ? "hidden" : "visible"}><ToastRegion {...limits} toasts={toasts} onToastsChange={setToasts}><Capture /></ToastRegion></Activity></HjmNativeProvider>;
  }
  await act(async () => { renderer = create(<Page hidden={false} />); });
  await act(async () => { renderer!.update(<Page hidden />); });
  await act(async () => { pass([]); });
  let result: unknown;
  await act(async () => { result = controller.publish(stays("job", { description: "job done" })); });
  expect(result).toEqual({ outcome: "added", id: "job", position: "visible" });
  await act(async () => { renderer!.update(<Page hidden={false} />); });
  expect([list.map(({ description }) => description), shown("job"), shown("job done")]).toEqual([["job done"], false, true]);
});

it("refuses toasts once the region is gone, and leaves the product's list alone", async () => {
  await act(async () => { renderer = create(<Product start={[stays("keep")]} region="visible" />); });
  const late = controller;
  await act(async () => { renderer!.update(<Product start={[]} region="gone" />); });
  await settled();
  expect(late.publish(stays("done"))).toEqual({ outcome: "ignored", id: "done", reason: "disposed" });
  expect(late.dismiss("keep")).toBe(false);
  expect(ids()).toEqual(["keep"]);
});

// 2026-12-24 review: outside a touch React runs the effect cleanups of what is gone after a microtask, when the region is
// already over. What a child called there threw and took the whole tree down. `act` would run them at once.
it.each(["default", "transition"])("lets a child call the region from its effect cleanup as both go in a %s update", async lane => {
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
  const toasts = [stays("keep")], answers: boolean[] = [];
  let leave = () => {};
  function Child() {
    const region = useToastRegion();
    useEffect(() => () => { answers.push(region.dismiss("keep")); region.publish(stays("bye")); }, [region]);
    return null;
  }
  function Page() {
    const [open, setOpen] = useState(true);
    leave = () => setOpen(false);
    return <HjmNativeProvider reducedMotion>{open ? <ToastRegion toasts={toasts}><Child /></ToastRegion> : <Text>next page</Text>}</HjmNativeProvider>;
  }
  env.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    renderer = create(<Page />);
    await vi.waitFor(() => expect(shown("keep")).toBe(true));
    if (lane === "transition") startTransition(leave); else leave();
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(shown("next page")).toBe(true);
  } finally { env.IS_REACT_ACT_ENVIRONMENT = true; }
});

// 2026-12-24 review: the list of a transition that is still suspended took the toast away from under the finger.
it.each(["답장 열기", "읽음 표시"])("answers %s on a toast that a suspended transition is about to take out", async label => {
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
  const onPress = vi.fn(), onAction = vi.fn(), onDismiss = vi.fn(), never = new Promise<void>(() => {});
  let leave = () => {}, asked = 0;
  function Screen({ next }: { next: boolean }) { if (next) { asked += 1; use(never); } return <Text>home</Text>; }
  function Page() {
    const [next, setNext] = useState(false);
    const [toasts, setToasts] = useState<readonly ToastDescriptor[]>([stays("job", { press: { accessibilityLabel: "답장 열기", onPress }, action: { label: "읽음 표시", onAction }, onDismiss })]);
    leave = () => { setNext(true); setToasts([]); };
    return <HjmNativeProvider reducedMotion><ToastRegion toasts={toasts} onToastsChange={setToasts}><Suspense fallback={null}><Screen next={next} /></Suspense></ToastRegion></HjmNativeProvider>;
  }
  env.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    renderer = create(<Page />);
    await vi.waitFor(() => expect(shown("job")).toBe(true));
    startTransition(leave);
    await vi.waitFor(() => expect(asked).toBeGreaterThan(0));
    expect([shown("job"), shown("home")]).toEqual([true, true]);
    renderer.root.findAll(node => typeof node.props.onTouchStart === "function")[0]?.props.onTouchStart();
    expect(onDismiss).not.toHaveBeenCalled();
    control(label).props.onPress();
    expect([onPress.mock.calls.length, onAction.mock.calls.length]).toEqual(label === "답장 열기" ? [1, 0] : [0, 1]);
    // Told once the exit is over, which starts in an effect: nothing runs those at once outside `act`.
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalled());
    expect(onDismiss.mock.calls).toEqual([[label === "답장 열기" ? "press" : "action"]]);
  } finally { env.IS_REACT_ACT_ENVIRONMENT = true; }
});

// A region whose own child suspends renders the product's new list without committing it.
it("publishes onto the list it was hidden with, not onto the one last seen", async () => {
  let list: readonly ToastDescriptor[] = [], wait = () => {};
  const never = new Promise<void>(() => {});
  function Slow({ loading }: { loading: boolean }) { if (loading) use(never); return null; }
  function Page() {
    const [toasts, setToasts] = useState<readonly ToastDescriptor[]>([stays("old")]);
    const [loading, setLoading] = useState(false);
    list = toasts; wait = () => { setLoading(true); setToasts([stays("new")]); };
    return <HjmNativeProvider reducedMotion><Suspense fallback={null}><ToastRegion toasts={toasts} onToastsChange={setToasts}><Capture /></ToastRegion><Slow loading={loading} /></Suspense></HjmNativeProvider>;
  }
  await act(async () => { renderer = create(<Page />); });
  await act(async () => { wait(); });
  await act(async () => { controller.publish(stays("next")); });
  expect(list.map(({ id }) => id)).toEqual(["new", "next"]);
});

it("keeps an answered toast away when a child suspends during its exit and every render passes a new list", async () => {
  const onDismiss = vi.fn();
  let list: readonly ToastDescriptor[] = [], load = () => {}, loaded = () => {};
  const data = new Promise<void>(resolve => { loaded = resolve; });
  function Slow({ loading }: { loading: boolean }) { if (loading) use(data); return null; }
  function Page() {
    const [toasts, setToasts] = useState<readonly ToastDescriptor[]>([stays("ask", { action: { label: "보기", onAction() {} }, onDismiss }), stays("keep")]);
    const [loading, setLoading] = useState(false);
    list = toasts; load = () => setLoading(true);
    return <HjmNativeProvider reducedMotion={false}><Suspense fallback={null}>
      <ToastRegion toasts={[...toasts]} onToastsChange={setToasts}><Slow loading={loading} /></ToastRegion>
    </Suspense></HjmNativeProvider>;
  }
  await act(async () => { renderer = create(<Page />); });
  await act(async () => { control("보기").props.onPress(); });
  await act(async () => { load(); });
  expect(list.map(({ id }) => id)).toEqual(["keep"]);
  await act(async () => { loaded(); });
  await settled();
  expect([shown("ask"), shown("keep")]).toEqual([false, true]);
  expect(onDismiss.mock.calls).toEqual([["action"]]);
});
