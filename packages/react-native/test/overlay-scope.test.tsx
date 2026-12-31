// Overlays and the screen that opened them (overlay-scope.tsx, 2026-12-23): on an iOS stack push a presented Modal stays
// where it is, so a menu opened on one letter stood over the next one and acted on the wrong person. The Modal is a
// stand-in here: these tests prove the wiring and the order of the props, not what UIKit does with them.
import { Activity, createContext, createElement, StrictMode, Suspense, use, useContext, useEffect, useState, type ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Modal, Platform, Pressable, View } from "react-native";
import type { ComponentRef } from "react";
import type { AlertDialogRequest } from "@hjmds/design-contracts/components/alert-dialog";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { AlertDialogQueueProvider, useAlertDialogQueue } from "../src/alert-dialog-queue.js";
import { ContextMenu } from "../src/context-menu.js";
import { ImageViewer } from "../src/image-viewer.js";
import { useOverlayGate } from "../src/internal/overlay-gate.js";
import { OverlayNestingContext, ParkedQuestionsContext, useParkedQuestions, type ParkedQuestions } from "../src/internal/overlay-nesting.js";
import { Menu } from "../src/navigation.js";
import { createRouteOverlayScope, OverlayScopeProvider, type OverlayScope } from "../src/overlay-scope.js";
import { AlertDialog, Dialog, ImmersiveOverlay, Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { driveAnimations } from "./driven-animations.js";

// ImageViewer is here for its window alone; its gesture packages need the native runtime (as in image-viewer-host.test.tsx).
vi.mock("react-native-reanimated", () => import("./reanimated.stub.js"));
vi.mock("react-native-gesture-handler", () => ({ GestureHandlerRootView: "GestureRoot" }));
vi.mock("react-native-zoom-toolkit", () => ({
  Gallery: (props: { data: unknown[]; renderItem: (item: unknown) => ReactNode; initialIndex: number }) =>
    createElement("Gallery", props, props.renderItem(props.data[props.initialIndex])),
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const front: OverlayScope = { active: true, id: "letter-1" };
const covered: OverlayScope = { active: false, id: "letter-1" };
let scope: OverlayScope | null = front;
// A context, as a router's route is: a screen that leaves is heard by overlays whose own props did not change.
const ScreenScope = createContext<OverlayScope | null>(null);
const useScope = () => useContext(ScreenScope);
let renderer: ReactTestRenderer | undefined;

beforeEach(() => { vi.useFakeTimers(); scope = front; });
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  Platform.OS = "android";
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const tree = (node: ReactNode) => (
  <ScreenScope.Provider value={scope}><OverlayScopeProvider useScope={useScope}><HjmNativeProvider reducedMotion theme="light">{node}</HjmNativeProvider></OverlayScopeProvider></ScreenScope.Provider>
);
function render(node: ReactNode, next: OverlayScope | null = scope) {
  scope = next;
  act(() => {
    if (renderer) renderer.update(tree(node));
    else renderer = create(tree(node), { createNodeMock: () => ({}) });
  });
}
/** Lets exits, the teardown task and settled promises finish. */
const settle = async () => { for (let i = 0; i < 4; i++) await act(async () => { await vi.advanceTimersByTimeAsync(500); }); };
const windows = () => renderer!.root.findAll((node) => String(node.type) === "Modal");
const pressable = (label: string): ReactTestInstance => renderer!.root.findAll((node) => node.type === Pressable && node.props.accessibilityLabel === label).at(-1)!;
const press = (label: string) => act(() => pressable(label).props.onPress({}));
const returnFocusRef = { current: {} as ComponentRef<typeof View> };

// --- The gate itself -------------------------------------------------------------------------------------------------

type Gate = ReturnType<typeof useOverlayGate>;
let gate: Gate;
function Probe(props: Parameters<typeof useOverlayGate>[0]) {
  gate = useOverlayGate(props);
  return null;
}

it("changes nothing without a provider or outside a screen", () => {
  const notifyLeave = vi.fn();
  act(() => { renderer = create(<Probe open notifyLeave={notifyLeave} />); });
  expect(gate).toMatchObject({ shown: true });
  render(<Probe open notifyLeave={notifyLeave} />, null);
  expect(gate).toMatchObject({ shown: true });
  expect(notifyLeave).not.toHaveBeenCalled();
});

it("hides at once, asks its owner to close once per departure, and stays hidden while the owner refuses", () => {
  const notifyLeave = vi.fn();
  const ui = <Probe open notifyLeave={notifyLeave} />;
  render(ui);
  render(ui, covered);
  render(ui, covered);
  expect(gate.shown).toBe(false);
  expect(gate.departedRef.current).toBe(true);
  expect(notifyLeave).toHaveBeenCalledOnce();
  render(ui, front);
  expect(gate.shown).toBe(true);
  render(ui, covered);
  expect(notifyLeave).toHaveBeenCalledTimes(2);
});

it("does not ask about work in progress or an overlay that cannot be dismissed", () => {
  const notifyLeave = vi.fn();
  // The busy one last: it has to be the one still mounted when its work ends below.
  for (const state of [{ keeps: true }, { busy: true }]) {
    render(<Probe key={JSON.stringify(state)} open {...state} notifyLeave={notifyLeave} />, front);
    render(<Probe key={JSON.stringify(state)} open {...state} notifyLeave={notifyLeave} />, covered);
    expect(gate.shown).toBe(false);
  }
  // Work that ends while hidden is not asked about either: a failure still has to show its error.
  render(<Probe key={JSON.stringify({ busy: true })} open busy={false} notifyLeave={notifyLeave} />, covered);
  expect(notifyLeave).not.toHaveBeenCalled();
});

it("asks even an undismissable overlay once its screen shows another target, after its work is done", () => {
  const notifyLeave = vi.fn();
  const ui = (busy: boolean) => <Probe open keeps busy={busy} notifyLeave={notifyLeave} />;
  render(ui(true));
  render(ui(true), { active: true, id: "letter-2" });
  expect(gate.shown).toBe(false);
  expect(notifyLeave).not.toHaveBeenCalled();
  render(ui(false));
  expect(notifyLeave).toHaveBeenCalledExactlyOnceWith({ moved: true });
});

it("asks again, as moved, when a covered screen whose owner refused changes its target", () => {
  const notifyLeave = vi.fn();
  const ui = <Probe open notifyLeave={notifyLeave} />;
  render(ui);
  render(ui, covered);
  render(ui, { active: false, id: "letter-2" });
  render(ui, { active: true, id: "letter-2" });
  expect(notifyLeave.mock.calls).toEqual([[{}], [{ moved: true }]]);
  expect(gate.shown).toBe(false);
});

it("opens a Sheet again for the new target when its owner refuses only a covered screen", async () => {
  const change = vi.fn((next: boolean, detail: { reason: string; moved?: true }) => {
    if (!next && detail.reason === "programmatic" && !detail.moved) return;
    open = next;
  });
  let open = true;
  const ui = () => <Sheet open={open} onOpenChange={change} title="시트" closeLabel="닫기" />;
  render(ui());
  render(ui(), covered);
  expect(open).toBe(true);
  await settle();
  render(ui(), { active: true, id: "letter-2" });
  expect(change).toHaveBeenLastCalledWith(false, { reason: "programmatic", moved: true });
  render(ui());
  await settle();
  open = true;
  render(ui());
  await settle();
  expect(windows()).toHaveLength(1);
});

it("remembers that the screen left, also after it came back", () => {
  const ui = <Probe open notifyLeave={() => undefined} />;
  render(ui);
  const stillHere = gate.capture();
  expect(stillHere()).toBe(true);
  render(ui, covered);
  expect(stillHere()).toBe(false);
  render(ui, front);
  expect(stillHere()).toBe(false);
  expect(gate.capture()()).toBe(true);
});

it("does not take a Suspense fallback on its own screen for a departure", async () => {
  let load!: () => void;
  const data = new Promise<void>((done) => { load = done; });
  function Reads({ now }: Readonly<{ now: boolean }>) { if (now) use(data); return null; }
  const ui = (now: boolean) => <Suspense fallback={null}><Probe open notifyLeave={() => undefined} /><Reads now={now} /></Suspense>;
  render(ui(false));
  const stillHere = gate.capture();
  render(ui(true));
  await act(async () => { load(); await data; });
  expect(stillHere()).toBe(true);
});

it("names a route by its path params and the listed search params only", () => {
  const RouteContext = createContext<{ key: string; name: string; params?: object | undefined } | undefined>(undefined);
  const useRouteScope = createRouteOverlayScope({ RouteContext, useIsFocused: () => true, targetParams: { "a/[id]": ["group"] } });
  let read: OverlayScope | null = null;
  function Read() { read = useRouteScope(); return null; }
  const id = (params: object, name = "a/[id]") => {
    act(() => {
      const ui = <RouteContext.Provider value={{ key: "k", name, params }}><Read /></RouteContext.Provider>;
      if (renderer) renderer.update(ui); else renderer = create(ui);
    });
    return read!.id;
  };
  expect(id({ id: "1", group: "g", filter: "x" })).toBe(id({ id: "1", group: "g", filter: "y" }));
  expect(id({ id: "1", group: "g" })).not.toBe(id({ id: "2", group: "g" }));
  expect(id({ id: "1", group: "g" })).not.toBe(id({ id: "1", group: "h" }));
  expect(id({ path: ["a", "b"] }, "files/[...path]")).not.toBe(id({ path: ["a", "c"] }, "files/[...path]"));
  act(() => renderer!.unmount());
  act(() => { renderer = create(<Read />); });
  expect(read).toBeNull();
});

// --- Overlays --------------------------------------------------------------------------------------------------------

it("closes Dialog, Sheet, Menu and ImmersiveOverlay as programmatic, without moving focus to the covered screen", async () => {
  const focus = vi.spyOn(AccessibilityInfo, "setAccessibilityFocus");
  const cases: readonly ((open: boolean, change: (...args: unknown[]) => void) => ReactNode)[] = [
    (open, change) => <Dialog key="dialog" open={open} onOpenChange={change} title="제목" closeLabel="닫기" returnFocusRef={returnFocusRef} />,
    (open, change) => <Sheet key="sheet" open={open} onOpenChange={change} title="시트" closeLabel="닫기" returnFocusRef={returnFocusRef} />,
    (open, change) => <Menu key="menu" open={open} onOpenChange={change} triggerLabel="메뉴" dismissLabel="닫기" items={[{ id: "a", label: "가" }]} />,
    (open, change) => <ImmersiveOverlay key="immersive" open={open} onOpenChange={change} label="전체" exitLabel="나가기" returnFocusRef={returnFocusRef}>{null}</ImmersiveOverlay>,
  ];
  for (const overlay of cases) {
    const change = vi.fn();
    render(overlay(true, change), front);
    await settle();
    expect(windows()).toHaveLength(1);
    focus.mockClear();
    render(overlay(true, change), covered);
    expect(change).toHaveBeenCalledOnce();
    expect(change.mock.calls[0]![0]).toBe(false);
    expect(JSON.stringify(change.mock.calls[0]![1])).toContain("programmatic");
    render(overlay(false, change), covered);
    await settle();
    expect(windows()).toHaveLength(0);
    expect(focus).not.toHaveBeenCalled();
  }
});

it("tells a Sheet's owner that it was left, and stays silent while the owner keeps it open", async () => {
  const done = vi.fn();
  const ui = (open: boolean) => <Sheet open={open} onOpenChange={() => undefined} onDismissComplete={done} title="시트" closeLabel="닫기" />;
  render(ui(true));
  await settle();
  render(ui(true), covered);
  await settle();
  expect(windows()).toHaveLength(0);
  expect(done).not.toHaveBeenCalled();
  render(ui(true), front);
  await settle();
  expect(windows()).toHaveLength(1);
  render(ui(false), covered);
  await settle();
  expect(done).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ left: true }));
});

it("drops a menu choice whose screen left before the menu was gone", async () => {
  const act1 = vi.fn();
  const ui = (open: boolean) => <Menu open={open} onOpenChange={() => undefined} onActionAfterDismiss={act1} triggerLabel="메뉴" dismissLabel="닫기" items={[{ id: "block", label: "차단" }]} />;
  render(ui(true));
  press("차단");
  render(ui(false), covered);
  await settle();
  render(ui(false), front);
  await settle();
  expect(act1).not.toHaveBeenCalled();
});

it("ignores a ContextMenu row lifted after the screen left", async () => {
  const onAction = vi.fn();
  const ui = (open: boolean) => <ContextMenu open={open} anchorY={100} onOpenChange={() => undefined} onAction={onAction} accessibilityLabel="동작" items={[{ id: "block", label: "차단" }]}><Pressable /></ContextMenu>;
  render(ui(true));
  await settle();
  const lifted = pressable("차단").props.onPress as () => void;
  render(ui(true), covered);
  act(() => lifted());
  render(ui(false), covered);
  await settle();
  expect(onAction).not.toHaveBeenCalled();
});

// --- AlertDialog -----------------------------------------------------------------------------------------------------

function work() {
  let resolve!: () => void, reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
const confirmRequest = (onConfirm: () => Promise<void>): AlertDialogRequest => ({
  mode: "confirm", title: "삭제할까요", description: "되돌릴 수 없어요", confirmLabel: "삭제", cancelLabel: "취소",
  onConfirm, fallbackErrorMessage: "지우지 못했어요",
});

it("answers an untouched question as cancelled when its screen leaves", async () => {
  const onResult = vi.fn();
  render(<AlertDialog defaultOpen request={confirmRequest(async () => undefined)} onResult={onResult} />);
  await settle();
  render(<AlertDialog defaultOpen request={confirmRequest(async () => undefined)} onResult={onResult} />, covered);
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "cancelled", reason: "programmatic" }, { left: true });
});

it("lets a running confirmation finish behind another screen and reports it as confirmed", async () => {
  const running = work(), request = confirmRequest(() => running.promise), onResult = vi.fn(), onOpenChange = vi.fn();
  const ui = <AlertDialog defaultOpen request={request} onOpenChange={onOpenChange} onResult={onResult} />;
  render(ui);
  await settle();
  press("삭제");
  render(ui, covered);
  await settle();
  expect(windows()).toHaveLength(0);
  expect(onOpenChange).not.toHaveBeenCalled();
  running.resolve();
  await settle();
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, { reason: "confirm" });
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, { left: true });
});

it("shows a confirmation that failed behind another screen, with its error, on return", async () => {
  const running = work(), request = confirmRequest(() => running.promise), onResult = vi.fn();
  const ui = <AlertDialog defaultOpen request={request} onResult={onResult} />;
  render(ui);
  await settle();
  press("삭제");
  render(ui, covered);
  running.reject(new Error("offline"));
  await settle();
  expect(onResult).not.toHaveBeenCalled();
  render(ui, front);
  await settle();
  expect(windows()).toHaveLength(1);
  expect(renderer!.root.findAll((node) => node.props.children === "지우지 못했어요").length).toBeGreaterThan(0);
});

it("still gives a result for a question opened on a covered screen", async () => {
  const onResult = vi.fn(), request = confirmRequest(async () => undefined);
  const ui = (open: boolean) => <AlertDialog open={open} request={request} onResult={onResult} />;
  render(ui(false), covered);
  render(ui(true));
  expect(windows()).toHaveLength(0);
  render(ui(false));
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "cancelled", reason: "programmatic" }, { left: true });
});

function Question({ request, onResult }: Readonly<{ request: AlertDialogRequest; onResult: (...args: unknown[]) => void }>) {
  const [open, setOpen] = useState(true);
  return <AlertDialog open={open} onOpenChange={(next) => setOpen(next)} request={request} onResult={onResult} />;
}

it("gives the answer about one target to the callback of that target", async () => {
  const running = work(), first = vi.fn(), second = vi.fn(), request = confirmRequest(() => running.promise);
  render(<Question request={request} onResult={first} />);
  await settle();
  press("삭제");
  render(<Question request={request} onResult={second} />, { active: true, id: "letter-2" });
  running.resolve();
  await settle();
  expect(first).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, { left: true });
  expect(second).not.toHaveBeenCalled();
});

it("follows the render until it is answered, then keeps the action, the copy and the callback together", async () => {
  const running = work(), stale = vi.fn(), fresh = vi.fn(), later = vi.fn(), action = vi.fn(() => running.promise);
  render(<Question request={confirmRequest(async () => undefined)} onResult={stale} />);
  await settle();
  render(<Question request={confirmRequest(action)} onResult={fresh} />);
  press("삭제");
  render(<Question request={{ ...confirmRequest(async () => undefined), title: "다른 글을 삭제할까요" }} onResult={later} />);
  expect(renderer!.root.findAll((node) => node.props.children === "다른 글을 삭제할까요")).toHaveLength(0);
  running.resolve();
  await settle();
  expect(action).toHaveBeenCalledOnce();
  expect(stale).not.toHaveBeenCalled();
  expect(later).not.toHaveBeenCalled();
  expect(fresh).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

it("retries with the action of the render on screen", async () => {
  const signedOut = vi.fn(async () => { throw new Error("no session"); }), signedIn = vi.fn(async () => undefined), onResult = vi.fn();
  render(<Question request={confirmRequest(signedOut)} onResult={onResult} />);
  await settle();
  press("삭제");
  await settle();
  render(<Question request={confirmRequest(signedIn)} onResult={onResult} />);
  press("삭제");
  await settle();
  expect(signedOut).toHaveBeenCalledOnce();
  expect(signedIn).toHaveBeenCalledOnce();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

// On React Native a 0 ms timer can run before the render that a promise callback scheduled. Inside one act React holds
// that render back until the end, which gives the same order.
it("reports a confirmation as confirmed when timers run before its owner's close is rendered", async () => {
  const onResult = vi.fn();
  render(<Question request={confirmRequest(async () => undefined)} onResult={onResult} />, null);
  await settle();
  await act(async () => {
    pressable("삭제").props.onPress({});
    for (let i = 0; i < 10; i++) await Promise.resolve();
    vi.advanceTimersByTime(50);
    expect(shownWindows()).toHaveLength(1);
  });
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

it("settles a queued question as confirmed in that order too", async () => {
  let ask!: ReturnType<typeof useAlertDialogQueue>;
  function Host() { ask = useAlertDialogQueue(); return null; }
  render(<AlertDialogQueueProvider scope="letter-1"><Host /></AlertDialogQueueProvider>, null);
  let result: unknown;
  await act(async () => { void ask.open(confirmRequest(async () => undefined)).then((value) => { result = value; }); });
  await settle();
  await act(async () => {
    pressable("삭제").props.onPress({});
    for (let i = 0; i < 10; i++) await Promise.resolve();
    vi.advanceTimersByTime(50);
  });
  await settle();
  expect(result).toEqual({ outcome: "confirmed" });
});

it("answers the first question and shows the next when its owner reopens at once", async () => {
  const onResult = vi.fn();
  function Chain() {
    const [open, setOpen] = useState(true);
    const [asked, setAsked] = useState(1);
    useEffect(() => { if (!open && asked < 2) { setAsked(2); setOpen(true); } }, [asked, open]);
    return <AlertDialog open={open} onOpenChange={(next) => setOpen(next)} request={confirmRequest(async () => undefined)} onResult={onResult} />;
  }
  render(<Chain />, null);
  await settle();
  press("삭제");
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
  expect(shownWindows()).toHaveLength(1);
  press("삭제");
  await settle();
  expect(onResult).toHaveBeenCalledTimes(2);
  expect(onResult).toHaveBeenLastCalledWith({ outcome: "confirmed" }, {});
  expect(shownWindows()).toHaveLength(0);
});

it("does not close the next question with the late success of one its owner had closed", async () => {
  const running = work(), change = vi.fn(), onResult = vi.fn();
  const first = confirmRequest(() => running.promise), second = { ...confirmRequest(async () => undefined), title: "다음 글을 삭제할까요" };
  const ui = (open: boolean, request: AlertDialogRequest) => <AlertDialog open={open} onOpenChange={change} request={request} onResult={onResult} />;
  render(ui(true, first), null);
  await settle();
  press("삭제");
  render(ui(false, first));
  render(ui(true, second));
  await act(async () => { running.resolve(); for (let i = 0; i < 10; i++) await Promise.resolve(); });
  await settle();
  expect(change).not.toHaveBeenCalled();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
  expect(renderer!.root.findAll((node) => node.props.children === "다음 글을 삭제할까요").length).toBeGreaterThan(0);
});

it("asks again when a hidden Activity comes back", async () => {
  const onConfirm = vi.fn(async () => undefined), onResult = vi.fn();
  const ui = (mode: "visible" | "hidden") => <Activity mode={mode}><Question request={confirmRequest(onConfirm)} onResult={onResult} /></Activity>;
  render(ui("visible"), null);
  await settle();
  render(ui("hidden"));
  await settle();
  render(ui("visible"));
  await settle();
  press("삭제");
  await settle();
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

it("is not left when the screen was back before the work succeeded", async () => {
  const running = work(), onResult = vi.fn(), request = confirmRequest(() => running.promise);
  render(<Question request={request} onResult={onResult} />);
  await settle();
  press("삭제");
  render(<Question request={request} onResult={onResult} />, covered);
  render(<Question request={request} onResult={onResult} />, front);
  running.resolve();
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

it("still answers an owner that unmounts it on the close", async () => {
  const onResult = vi.fn();
  function Conditional() {
    const [target, setTarget] = useState<string | null>("letter-1");
    return target === null ? null : <AlertDialog open onOpenChange={(next) => { if (!next) setTarget(null); }} request={confirmRequest(async () => undefined)} onResult={onResult} />;
  }
  render(<Conditional />, null);
  await settle();
  press("삭제");
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, { left: true });
});

it("asks the current question when it was opened behind another screen", async () => {
  const before = vi.fn(async () => undefined), current = vi.fn(async () => undefined);
  const old = confirmRequest(before), next = confirmRequest(current);
  render(<AlertDialog open={false} request={old} />, covered);
  render(<AlertDialog open request={next} />);
  render(<AlertDialog open request={next} />, front);
  await settle();
  press("삭제");
  await settle();
  expect(before).not.toHaveBeenCalled();
  expect(current).toHaveBeenCalledOnce();
});

it("still answers when its owner closes late, after the work succeeded behind another screen", async () => {
  const running = work(), request = confirmRequest(() => running.promise), onResult = vi.fn();
  const ui = (open: boolean) => <AlertDialog open={open} request={request} onResult={onResult} />;
  render(ui(true));
  await settle();
  press("삭제");
  render(ui(true), covered);
  running.resolve();
  await settle();
  expect(onResult).not.toHaveBeenCalled();
  render(ui(false));
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "cancelled", reason: "programmatic" }, { left: true });
});

it("keeps its buttons working when mounted open in StrictMode", async () => {
  const onConfirm = vi.fn(async () => undefined), onResult = vi.fn();
  render(<StrictMode><Question request={confirmRequest(onConfirm)} onResult={onResult} /></StrictMode>, null);
  await settle();
  press("삭제");
  await settle();
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

// Without any scope: completeExit() refuses a busy session, which used to leave the layer, focus and reopening undone.
it("finishes and reopens after its owner closes it during a confirmation", async () => {
  const running = work(), request = confirmRequest(() => running.promise), onResult = vi.fn();
  const focus = vi.spyOn(AccessibilityInfo, "setAccessibilityFocus");
  const ui = (open: boolean) => <AlertDialog open={open} request={request} onResult={onResult} returnFocusRef={returnFocusRef} />;
  render(ui(true), null);
  await settle();
  press("삭제");
  focus.mockClear();
  render(ui(false));
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "cancelled", reason: "interrupted" }, {});
  expect(focus).toHaveBeenCalled();
  render(ui(true));
  await settle();
  expect(windows()).toHaveLength(1);
  expect(pressable("삭제").props.disabled).not.toBe(true);
});

// --- Nested windows (iOS: the report comes from UIKit) ------------------------------------------------------------------

const nested = (open: boolean, onDismissComplete: (...args: unknown[]) => void = () => undefined) => (
  <Sheet open={open} onOpenChange={() => undefined} onDismissComplete={onDismissComplete} title="바깥" closeLabel="닫기">
    <Dialog open={open} onOpenChange={() => undefined} title="안쪽" closeLabel="닫기" />
  </Sheet>
);
const shownWindows = () => renderer!.root.findAllByType(Modal).filter((node) => node.props.visible);

it("takes the inner window down before the outer one when their screen leaves", async () => {
  Platform.OS = "ios";
  render(nested(true));
  act(() => shownWindows()[0]!.props.onShow({}));
  act(() => shownWindows()[1]!.props.onShow({}));
  const inner = shownWindows()[1]!.props.onDismiss as () => void;
  render(nested(true), covered);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(shownWindows()).toHaveLength(1);
  act(() => inner());
  expect(shownWindows()).toHaveLength(0);
});

it("does not leave the outer window up when the inner one never reports that it is gone", async () => {
  Platform.OS = "ios";
  render(nested(true));
  act(() => shownWindows()[0]!.props.onShow({}));
  act(() => shownWindows()[1]!.props.onShow({}));
  render(nested(true), covered);
  await settle();
  expect(shownWindows()).toHaveLength(0);
});

it("reports the outer dismissal only once its window has gone", async () => {
  Platform.OS = "ios";
  const done = vi.fn();
  render(nested(true, done));
  act(() => shownWindows()[0]!.props.onShow({}));
  act(() => shownWindows()[1]!.props.onShow({}));
  const inner = shownWindows()[1]!.props.onDismiss as () => void;
  render(nested(false, done), covered);
  await act(async () => { await vi.advanceTimersByTimeAsync(200); });
  expect(shownWindows()).toHaveLength(1);
  expect(done).not.toHaveBeenCalled();
  act(() => inner());
  await settle();
  expect(shownWindows()).toHaveLength(0);
  expect(done).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ left: true }));
});

it("stays up when its screen is back before the inner window has gone", async () => {
  Platform.OS = "ios";
  const done = vi.fn();
  render(nested(true, done));
  act(() => shownWindows()[0]!.props.onShow({}));
  act(() => shownWindows()[1]!.props.onShow({}));
  const inner = shownWindows()[1]!.props.onDismiss as () => void;
  render(nested(true, done), covered);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  render(nested(true, done), front);
  act(() => inner());
  await settle();
  expect(shownWindows()).toHaveLength(2);
  expect(done).not.toHaveBeenCalled();
});

it("closes an overlay its owner keeps open with the window around it, first and without asking", async () => {
  Platform.OS = "ios";
  const done = vi.fn(), innerChange = vi.fn();
  const ui = (open: boolean) => (
    <Sheet open={open} onOpenChange={() => undefined} onDismissComplete={done} title="바깥" closeLabel="닫기">
      <Dialog open onOpenChange={innerChange} title="안쪽" closeLabel="닫기" />
    </Sheet>
  );
  render(ui(true), null);
  act(() => shownWindows()[0]!.props.onShow({}));
  act(() => shownWindows()[1]!.props.onShow({}));
  const inner = shownWindows()[1]!.props.onDismiss as () => void;
  render(ui(false));
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(shownWindows()).toHaveLength(1);
  expect(done).not.toHaveBeenCalled();
  act(() => inner());
  expect(shownWindows()).toHaveLength(0);
  await settle();
  expect(done).toHaveBeenCalledOnce();
  expect(innerChange).not.toHaveBeenCalled();
});

it("waits for an inner window that was still coming up", async () => {
  Platform.OS = "ios";
  render(nested(true), null);
  act(() => shownWindows()[0]!.props.onShow({}));
  // No onShow for the inner one yet: UIKit reports it at the end of the fade.
  render(nested(false));
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(shownWindows()).toHaveLength(1);
  await settle();
  expect(shownWindows()).toHaveLength(0);
});

// --- Nested windows (both platforms) ---------------------------------------------------------------------------------

it("lets an inner question finish its exit when both are closed at once", async () => {
  const onResult = vi.fn();
  function Both() {
    const [open, setOpen] = useState(true);
    return <ImmersiveOverlay open={open} onOpenChange={() => undefined} label="전체" exitLabel="나가기">
      <AlertDialog open={open} onOpenChange={(next) => setOpen(next)} request={confirmRequest(async () => undefined)} onResult={onResult} />
    </ImmersiveOverlay>;
  }
  render(<Both />, null);
  await settle();
  press("삭제");
  await settle();
  expect(shownWindows()).toHaveLength(0);
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

const goneWindow = { closing: false, hold: () => () => undefined, gone: () => true };

/** A sheet that stays open for its owner, with a question whose state lives outside it. */
function SheetQuestion({ request, onAsk, onResult }: Readonly<{ request: AlertDialogRequest; onAsk: (...args: unknown[]) => void; onResult: (...args: unknown[]) => void }>) {
  const [open, setOpen] = useState(true);
  return <Sheet open onOpenChange={() => undefined} title="바깥" closeLabel="닫기">
    <AlertDialog open={open} onOpenChange={(next, detail) => { onAsk(next, detail); setOpen(next); }} request={request} onResult={onResult} />
  </Sheet>;
}

it("closes a question whose work succeeds after its screen, and the sheet around it, have gone", async () => {
  const running = work(), action = vi.fn(() => running.promise), onAsk = vi.fn(), onResult = vi.fn();
  const ui = <SheetQuestion request={confirmRequest(action)} onAsk={onAsk} onResult={onResult} />;
  render(ui);
  await settle();
  press("삭제");
  render(ui, covered);
  await settle();
  // Nothing invisible is left over the next screen while it runs.
  expect(shownWindows()).toHaveLength(0);
  running.resolve();
  await settle();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "confirm" });
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, { left: true });
  render(ui, front);
  await settle();
  expect(shownWindows()).toHaveLength(1);
  expect(action).toHaveBeenCalledOnce();
});

it("takes the running question over when the sheet around it is back first", async () => {
  const running = work(), action = vi.fn(() => running.promise), onAsk = vi.fn(), onResult = vi.fn();
  const ui = <SheetQuestion request={confirmRequest(action)} onAsk={onAsk} onResult={onResult} />;
  render(ui);
  await settle();
  press("삭제");
  render(ui, covered);
  await settle();
  render(ui, front);
  await settle();
  expect(shownWindows()).toHaveLength(2);
  running.reject(new Error("offline"));
  await settle();
  expect(renderer!.root.findAll((node) => node.props.children === "지우지 못했어요").length).toBeGreaterThan(0);
  expect(action).toHaveBeenCalledOnce();
  action.mockResolvedValueOnce(undefined);
  press("삭제");
  await settle();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "confirm" });
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, {});
});

it("takes a running question over from a sheet raised again in the turn its window went", async () => {
  Platform.OS = "ios";
  const running = work(), action = vi.fn(() => running.promise), onAsk = vi.fn(), onResult = vi.fn();
  const ui = <SheetQuestion request={confirmRequest(action)} onAsk={onAsk} onResult={onResult} />;
  render(ui);
  for (const window of shownWindows()) act(() => window.props.onShow({}));
  press("삭제");
  const [outer, inner] = shownWindows();
  // No turn of the microtask queue from here to the new dialog.
  render(ui, covered);
  act(() => inner!.props.onDismiss());
  render(ui, front);
  act(() => outer!.props.onDismiss());
  expect(shownWindows()).toHaveLength(2);
  running.resolve();
  await settle();
  expect(action).toHaveBeenCalledOnce();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "confirm" });
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, expect.anything());
});

it.each(["at once", "after it was covered"])("asks to close a running question left behind by a sheet whose target changed %s", async (when) => {
  const running = work(), action = vi.fn(() => running.promise), onAsk = vi.fn(), onResult = vi.fn();
  const ui = <SheetQuestion request={confirmRequest(action)} onAsk={onAsk} onResult={onResult} />;
  render(ui);
  await settle();
  press("삭제");
  if (when !== "at once") { render(ui, covered); await settle(); expect(onAsk).not.toHaveBeenCalled(); }
  render(ui, { active: true, id: "letter-2" });
  await settle();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "programmatic", moved: true });
  running.reject(new Error("offline"));
  await settle();
  expect(onAsk).toHaveBeenCalledOnce();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "cancelled", reason: "programmatic" }, { left: true });
  expect(action).toHaveBeenCalledOnce();
});

it("asks to close a running question when the sheet around it is unmounted on its way down", async () => {
  Platform.OS = "ios";
  const running = work(), onAsk = vi.fn(), onResult = vi.fn();
  const question = <AlertDialog open onOpenChange={onAsk} request={confirmRequest(() => running.promise)} onResult={onResult} />;
  // Stands in for React Native, which keeps the content of an iOS Modal until UIKit reports it gone.
  const parked: { current: ParkedQuestions | null } = { current: null };
  function Owner({ children }: Readonly<{ children: ReactNode }>) {
    const own = useParkedQuestions(true);
    parked.current = own;
    return <ParkedQuestionsContext.Provider value={own}><OverlayNestingContext.Provider value={goneWindow}>{children}</OverlayNestingContext.Provider></ParkedQuestionsContext.Provider>;
  }
  render(<Owner>{question}</Owner>, null);
  await settle();
  press("삭제");
  render(null);
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "programmatic", moved: true });
  expect(parked.current!.questions.size).toBe(0);
  running.reject(new Error("offline"));
  await settle();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "cancelled", reason: "programmatic" }, { left: true });
});

it("keeps a question left behind by an inner sheet when another one opens beside that sheet", async () => {
  const running = work(), onAsk = vi.fn();
  const ui = (inner: boolean, other: boolean) => <Sheet open onOpenChange={() => undefined} title="바깥" closeLabel="닫기">
    <Sheet open={inner} onOpenChange={() => undefined} title="안쪽" closeLabel="닫기">
      <AlertDialog open onOpenChange={onAsk} request={confirmRequest(() => running.promise)} />
    </Sheet>
    <AlertDialog open={other} onOpenChange={() => undefined} request={{ ...confirmRequest(async () => undefined), title: "다른 질문" }} />
  </Sheet>;
  render(ui(true, false), null);
  await settle();
  press("삭제");
  render(ui(false, false));
  await settle();
  render(ui(false, true));
  await settle();
  running.resolve();
  await settle();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "confirm" });
});

it("does not close the next question with the success of one whose inner sheet went with the outer one", async () => {
  const running = work(), onResult = vi.fn();
  const remove = confirmRequest(() => running.promise);
  let show!: (next: { sheets: boolean; title: string | null }) => void;
  const onAsk = vi.fn();
  function Owner() {
    const [state, setState] = useState<{ sheets: boolean; title: string | null }>({ sheets: true, title: "가를 삭제할까요" });
    show = setState;
    return <Sheet open={state.sheets} onOpenChange={() => undefined} title="바깥" closeLabel="닫기">
      <Sheet open onOpenChange={() => undefined} title="안쪽" closeLabel="닫기">
        <AlertDialog open={state.title !== null} request={{ ...remove, title: state.title ?? "없음" }} onResult={onResult}
          onOpenChange={(next, detail) => { onAsk(next, detail); if (!next) setState((now) => ({ ...now, title: null })); }} />
      </Sheet>
    </Sheet>;
  }
  render(<Owner />, null);
  await settle();
  press("삭제");
  act(() => show({ sheets: false, title: "가를 삭제할까요" }));
  await settle();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "programmatic", moved: true });
  act(() => show({ sheets: true, title: "나를 삭제할까요" }));
  await settle();
  running.resolve();
  await settle();
  expect(onAsk).toHaveBeenCalledOnce();
  expect(onResult).toHaveBeenCalledExactlyOnceWith({ outcome: "confirmed" }, { left: true });
  expect(renderer!.root.findAll((node) => node.props.children === "나를 삭제할까요").length).toBeGreaterThan(0);
  expect(shownWindows()).toHaveLength(3);
});

it("asks to close a running question when its sheet is back without the dialog", async () => {
  const running = work(), onAsk = vi.fn();
  const ui = (open: boolean, dialog: boolean) => <Sheet open={open} onOpenChange={() => undefined} title="시트" closeLabel="닫기">
    {dialog ? <AlertDialog open onOpenChange={onAsk} request={confirmRequest(() => running.promise)} /> : null}
  </Sheet>;
  render(ui(true, true), null);
  await settle();
  press("삭제");
  render(ui(false, true));
  await settle();
  expect(onAsk).not.toHaveBeenCalled();
  render(ui(true, false));
  await settle();
  running.resolve();
  await settle();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "programmatic", moved: true });
});

it("shows the photo viewer's running question again when the viewer is back", async () => {
  const running = work(), action = vi.fn(() => running.promise), onAsk = vi.fn();
  const ui = (open: boolean) => <ImageViewer open={open} items={[{ id: "a", uri: "file:///A.png", label: "사진" }]} onClose={() => undefined}
    safeAreaInsets={{ top: 0, bottom: 0 }} closeLabel="닫기" previousLabel="이전" nextLabel="다음" loadingLabel="불러오는 중" errorLabel="표시 실패" retryLabel="재시도"
    actions={<AlertDialog open onOpenChange={onAsk} request={confirmRequest(action)} />} />;
  render(ui(true), null);
  await settle();
  press("삭제");
  render(ui(false));
  await settle();
  render(ui(true));
  await settle();
  expect(onAsk).not.toHaveBeenCalled();
  running.resolve();
  await settle();
  expect(action).toHaveBeenCalledOnce();
  expect(onAsk).toHaveBeenCalledExactlyOnceWith(false, { reason: "confirm" });
});

// --- A window reported up late ---------------------------------------------------------------------------------------

it.each([
  ["Sheet", (open: boolean, onShow: () => void) => <Sheet open={open} onOpenChange={() => undefined} onShow={onShow} title="시트" closeLabel="닫기" />],
  ["Dialog", (open: boolean, onShow: () => void) => <Dialog open={open} onOpenChange={() => undefined} onShow={onShow} title="창" closeLabel="닫기" />],
  ["AlertDialog", (open: boolean, onShow: () => void) => <AlertDialog open={open} onOpenChange={() => undefined} onShow={onShow} request={confirmRequest(async () => undefined)} />],
] as const)("goes down when the %s is reported up after its exit began", async (_name, ui) => {
  const motion = driveAnimations(), onShow = vi.fn();
  render(ui(true, onShow), null);
  render(ui(false, onShow));
  act(() => shownWindows()[0]!.props.onShow({}));
  expect(onShow).not.toHaveBeenCalled();
  motion.finish();
  expect(shownWindows()).toHaveLength(0);
});

it("asks a new question when it is opened again before its window was reported up", async () => {
  const motion = driveAnimations(), action = vi.fn(async () => undefined);
  const ui = (open: boolean) => <AlertDialog open={open} onOpenChange={() => undefined} request={confirmRequest(action)} />;
  render(ui(true), null);
  render(ui(false));
  render(ui(true));
  act(() => shownWindows()[0]!.props.onShow({}));
  motion.finish();
  await settle();
  expect(shownWindows()).toHaveLength(1);
  press("삭제");
  await settle();
  expect(action).toHaveBeenCalledOnce();
});
