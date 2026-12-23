// SwipeActions (2026-12-08 HJM extension design 2 §2): the position-only release, the vertical yield, the row-end more
// button and accessibility actions, reduced motion, focus, row surface, the armed callback and sheet ownership. The
// three behaviours kept from the ReanimatedSwipeable version (RTL side, hidden closed tiles, recycled rows) moved here
// from interaction-adapters.test.tsx and native-audit-adapters-2026-09-30.test.tsx with the engine change.
//
// Gesture Handler and Reanimated need the native runtime: the pan builder records its configuration and callbacks so a
// test can play a drag through them, and timings record their duration. This proves the row's decisions, not native
// gesture dispatch, UI-thread execution or the race with a parent scroll view (device checklist).
import { useState, type ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { swipeActionsBehavior } from "@hjmds/design-contracts/components/swipe-actions";
import { HjmNativeProvider } from "../src/provider.js";
import { SheetScrollOwnershipContext } from "../src/internal/sheet-body-scroll.js";
import { SwipeActions, type SwipeActionsProps } from "../src/swipe-actions.js";

const state = vi.hoisted(() => ({
  pans: [] as { config: Record<string, unknown>; handlers: Record<string, (...args: unknown[]) => void> }[],
  timed: [] as { value: number; duration: number | undefined }[],
  springs: [] as { value: number; velocity: unknown }[],
}));
vi.mock("react-native-gesture-handler", () => {
  const Pan = () => {
    const record = { config: {} as Record<string, unknown>, handlers: {} as Record<string, (...args: unknown[]) => void> };
    state.pans.push(record);
    const gesture: Record<string, (...args: unknown[]) => unknown> = {};
    for (const method of ["enabled", "maxPointers", "minDistance", "activeOffsetX", "activeOffsetY", "failOffsetY"]) {
      gesture[method] = (value: unknown) => { record.config[method] = value; return gesture; };
    }
    for (const method of ["onStart", "onUpdate", "onEnd"]) {
      gesture[method] = (handler: unknown) => { record.handlers[method] = handler as (...args: unknown[]) => void; return gesture; };
    }
    return gesture;
  };
  return { Gesture: { Pan }, GestureDetector: ({ children }: { children: ReactNode }) => children };
});
vi.mock("react-native-reanimated", async () => {
  const { useState } = await import("react");
  const { View } = await import("react-native");
  return {
    default: { View },
    cancelAnimation: () => undefined,
    Easing: { bezier: () => (value: number) => value },
    useSharedValue(initial: number) {
      const [port] = useState(() => ({ value: initial }));
      return port;
    },
    useAnimatedStyle: (resolve: () => unknown) => resolve(),
    withSpring: (value: number, config: { velocity?: unknown }) => { state.springs.push({ value, velocity: config.velocity }); return value; },
    withTiming: (value: number, config: { duration?: number } | undefined) => { state.timed.push({ value, duration: config?.duration }); return value; },
  };
});
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let tree: ReactTestRenderer | undefined;
beforeEach(() => { state.pans.length = 0; state.timed.length = 0; state.springs.length = 0; });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });

const actions = [{ id: "archive", label: "Archive" }, { id: "delete", label: "Delete", intent: "danger" as const }];
const base: SwipeActionsProps = {
  rowId: "row", label: "Row", actionsLabel: "More", openRowId: null, onOpenRowChange: () => undefined,
  actions, onAction: () => undefined, onError: () => undefined, children: "content",
};
type Options = Readonly<{ reduced?: boolean; direction?: "ltr" | "rtl"; keepScroll?: () => void }>;
const element = (props: Partial<SwipeActionsProps>, { reduced = false, direction = "ltr", keepScroll }: Options = {}) => {
  const row = <SwipeActions {...base} {...props} />;
  return <HjmNativeProvider reducedMotion={reduced} direction={direction} theme="light">
    {keepScroll ? <SheetScrollOwnershipContext.Provider value={{ keepScroll }}>{row}</SheetScrollOwnershipContext.Provider> : row}
  </HjmNativeProvider>;
};
const flat = (node: ReactTestInstance) => (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;
/** Lays out the row (343 wide) and the labels (40 each): tiles are 76 + 76, so the panel is 152 and opens past 60.8. */
function render(props: Partial<SwipeActionsProps> = {}, options: Options = {}) {
  act(() => { tree = create(element(props, options)); });
  const root = tree!.root.find((node) => String(node.type) === "View" && node.props.accessibilityLabel === (props.label ?? base.label));
  act(() => root.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 343, height: 56 } } }));
  for (const label of tree!.root.findAll((node) => String(node.type) === "View" && typeof node.props.onLayout === "function" && node !== root)) {
    act(() => label.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 40, height: 20 } } }));
  }
  return tree!;
}
const rerender = (props: Partial<SwipeActionsProps>, options: Options = {}) => act(() => tree!.update(element(props, options)));
const pan = () => state.pans.at(-1)!;
const drag = (dx: number, velocityX = 0, dy = 0) => act(() => {
  const { handlers } = pan();
  handlers.onStart!();
  handlers.onUpdate!({ translationX: dx, translationY: dy });
  handlers.onEnd!({ velocityX, velocityY: 0 }, true);
});
const panel = () => tree!.root.find((node) => String(node.type) === "View" && flat(node).position === "absolute" && flat(node).width === 152);
const tiles = () => panel().findAll((node) => String(node.type) === "Pressable");
const more = () => tree!.root.find((node) => String(node.type) === "Pressable" && node.props.accessibilityLabel === "More");
const rowView = () => tree!.root.find((node) => String(node.type) === "View" && flat(node).flexDirection === "row" && flat(node).backgroundColor !== undefined && flat(node).width === undefined);

it("yields vertical drags to the scroll around it and drags one finger past 12pt sideways", () => {
  render();
  expect(pan().config).toMatchObject({ enabled: true, maxPointers: 1, activeOffsetX: [-12, 12], failOffsetY: [-12, 12] });
  expect(swipeActionsBehavior.activeOffsetPx).toBe(12);
});

it("decides from where the row is let go, not how fast: a quick short flick stays closed, a slow long drag opens", () => {
  const change = vi.fn(), action = vi.fn();
  render({ onOpenRowChange: change, onAction: action });
  drag(-50, -3000);
  expect(change).not.toHaveBeenCalled();
  expect(state.springs.at(-1)).toEqual({ value: 0, velocity: -3000 });
  drag(-70, 0);
  expect(change).toHaveBeenLastCalledWith("row");
  expect(state.springs.at(-1)?.value).toBe(-152);
  // A drag far past the panel still only reveals: nothing runs without pressing a tile.
  drag(-400, -3000);
  expect(action).not.toHaveBeenCalled();
});

it("puts the tiles behind the row's end, on the left and mirrored under RTL, and opens toward the start", () => {
  const change = vi.fn();
  render({ onOpenRowChange: change }, { direction: "rtl" });
  expect(flat(panel())).toMatchObject({ left: 0, direction: "rtl", flexDirection: "row", top: 0, bottom: 0 });
  drag(-70);
  expect(change).not.toHaveBeenCalled();
  drag(70);
  expect(change).toHaveBeenLastCalledWith("row");
});

it("hides closed tiles from assistive tech and touches, and shows them as buttons once the row is open", () => {
  render();
  expect(panel().props).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", pointerEvents: "none" });
  rerender({ openRowId: "row" });
  expect(panel().props).toMatchObject({ accessibilityElementsHidden: false, pointerEvents: "auto" });
  expect(tiles().map((tile) => [tile.props.accessibilityRole, tile.props.accessibilityLabel])).toEqual([["button", "Archive"], ["button", "Delete"]]);
  // Tiles fill the row height and are flat: danger is the danger button fill.
  expect(flat(tiles()[1]!).backgroundColor).toBe(THEMES.light.dangerFill);
  expect(flat(tiles()[0]!).backgroundColor).toBe(THEMES.light.surfaceAccent);
});

it("has no button under the row: the row-end more button toggles the open row and reports expanded", () => {
  const change = vi.fn();
  render({ onOpenRowChange: change });
  expect(tree!.root.findAll((node) => String(node.type) === "Text" && node.props.children === "More")).toHaveLength(0);
  expect(more().props.accessibilityState).toMatchObject({ expanded: false });
  act(() => more().props.onPress());
  expect(change).toHaveBeenLastCalledWith("row");
  expect(state.timed.at(-1)).toEqual({ value: -152, duration: swipeActionsBehavior.open.duration });
  rerender({ onOpenRowChange: change, openRowId: "row" });
  expect(more().props.accessibilityState).toMatchObject({ expanded: true });
  act(() => more().props.onPress());
  expect(change).toHaveBeenLastCalledWith(null);
  expect(state.timed.at(-1)).toEqual({ value: 0, duration: swipeActionsBehavior.close.duration });
});

it("closes when another row opens", () => {
  render({ openRowId: "row" });
  state.timed.length = 0;
  rerender({ openRowId: "other" });
  expect(state.timed).toEqual([{ value: 0, duration: swipeActionsBehavior.close.duration }]);
});

it("offers the actions as accessibility actions that run once and not again while pending", async () => {
  let finish!: () => void;
  const action = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  const change = vi.fn();
  render({ onAction: action, onOpenRowChange: change, openRowId: "row" });
  expect(more().props.accessibilityActions).toEqual([{ name: "archive", label: "Archive" }, { name: "delete", label: "Delete" }]);
  act(() => more().props.onAccessibilityAction({ nativeEvent: { actionName: "delete" } }));
  act(() => more().props.onAccessibilityAction({ nativeEvent: { actionName: "delete" } }));
  act(() => tiles()[0]!.props.onPress());
  expect(action).toHaveBeenCalledExactlyOnceWith("delete");
  await act(async () => { finish(); });
  expect(change).toHaveBeenCalledExactlyOnceWith(null);
});

it("ignores an earlier row's completion after the row view is recycled", async () => {
  let completeA!: () => void; let completeB!: () => void;
  const actionA = vi.fn(() => new Promise<void>((resolve) => { completeA = resolve; }));
  const actionB = vi.fn(() => new Promise<void>((resolve) => { completeB = resolve; }));
  const close = vi.fn();
  render({ rowId: "a", openRowId: "a", onAction: actionA, onOpenRowChange: close });
  act(() => tiles()[0]!.props.onPress());
  rerender({ rowId: "b", openRowId: "b", onAction: actionB, onOpenRowChange: close });
  act(() => tiles()[0]!.props.onPress());
  await act(async () => { completeA(); });
  expect(close).not.toHaveBeenCalled();
  act(() => tiles()[0]!.props.onPress());
  expect(actionB).toHaveBeenCalledOnce();
  await act(async () => { completeB(); });
  expect(close).toHaveBeenCalledExactlyOnceWith(null);
});

// 2026-12-13 device QA: a row whose own action removed it stayed open in the list's openRowId, so an undo restoring the
// same id drew it open. The row now releases the open state when it leaves while its action is pending.
let list!: Readonly<{ setRows(ids: string[]): void; openRowId: string | null }>;
function List({ onAction }: Readonly<{ onAction(id: string, remove: () => void): void | Promise<void> }>) {
  const [rows, setRows] = useState(["a", "b"]);
  const [openRow, setOpenRow] = useState<string | null>(null);
  list = { setRows, openRowId: openRow };
  return <HjmNativeProvider reducedMotion={false} direction="ltr" theme="light">
    {rows.map((id) => <SwipeActions key={id} {...base} rowId={id} label={`Row ${id}`} actionsLabel={`More ${id}`} openRowId={openRow}
      onOpenRowChange={setOpenRow} onAction={() => onAction(id, () => setRows((previous) => previous.filter((other) => other !== id)))} />)}
  </HjmNativeProvider>;
}
const moreOf = (id: string) => tree!.root.find((node) => String(node.type) === "Pressable" && node.props.accessibilityLabel === `More ${id}`);
const runDelete = (id: string) => moreOf(id).props.onAccessibilityAction({ nativeEvent: { actionName: "delete" } });

it("closes a row its own action removed, so an undo restoring the same id draws it closed", async () => {
  // On a device React commits the press's removal in a microtask queued before `run` resumes, so even a synchronous
  // onAction unmounts the row first. act would resume `run` first, so the removal and the finish are separate steps.
  let finish!: () => void;
  act(() => { tree = create(<List onAction={(_id, remove) => { remove(); return new Promise<void>((resolve) => { finish = resolve; }); }} />); });
  act(() => moreOf("a").props.onPress());
  expect(list.openRowId).toBe("a");
  act(() => runDelete("a"));
  expect(tree!.root.findAll((node) => node.props.accessibilityLabel === "More a")).toHaveLength(0);
  await act(async () => { finish(); });
  expect(list.openRowId).toBeNull();
  act(() => list.setRows(["a", "b"]));
  expect(moreOf("a").props.accessibilityState).toMatchObject({ expanded: false });
});

it("leaves a row opened while a removed row's action was pending open, whichever came first", async () => {
  let remove!: () => void; let finish!: () => void;
  const pendingDelete = (_id: string, removeRow: () => void) => new Promise<void>((resolve) => { remove = removeRow; finish = resolve; });
  // Removed first, then another row opened, then the action finishes.
  act(() => { tree = create(<List onAction={pendingDelete} />); });
  act(() => moreOf("a").props.onPress());
  act(() => runDelete("a"));
  act(() => remove());
  expect(list.openRowId).toBeNull();
  act(() => moreOf("b").props.onPress());
  await act(async () => { finish(); });
  expect(list.openRowId).toBe("b");
  act(() => tree!.unmount()); tree = undefined;
  // Another row opened first, then the action removes its row and finishes.
  act(() => { tree = create(<List onAction={pendingDelete} />); });
  act(() => moreOf("a").props.onPress());
  act(() => runDelete("a"));
  act(() => moreOf("b").props.onPress());
  act(() => remove());
  await act(async () => { finish(); });
  expect(list.openRowId).toBe("b");
  expect(moreOf("b").props.accessibilityState).toMatchObject({ expanded: true });
});

it("releases a recycled view's earlier open row when the view takes another rowId during that row's action", async () => {
  let finish!: () => void;
  const close = vi.fn();
  render({ rowId: "a", openRowId: "a", onAction: () => new Promise<void>((resolve) => { finish = resolve; }), onOpenRowChange: close });
  act(() => tiles()[0]!.props.onPress());
  rerender({ rowId: "b", openRowId: "a", onOpenRowChange: close });
  expect(close).toHaveBeenCalledExactlyOnceWith(null);
  await act(async () => { finish(); });
  expect(close).toHaveBeenCalledOnce();
});

it("turns the drag off under reduced motion and opens from the more button without motion", () => {
  const change = vi.fn();
  render({ onOpenRowChange: change }, { reduced: true });
  expect(pan().config.enabled).toBe(false);
  act(() => more().props.onPress());
  expect(change).toHaveBeenLastCalledWith("row");
  expect(state.timed).toHaveLength(0);
});

it("closes an open row and stops dragging when the screen loses focus", () => {
  const change = vi.fn();
  render({ openRowId: "row", onOpenRowChange: change, active: false });
  expect(change).toHaveBeenCalledWith(null);
  expect(pan().config.enabled).toBe(false);
});

it("paints the row with its surface", () => {
  render();
  expect(flat(rowView()).backgroundColor).toBe(THEMES.light.bg);
  rerender({ rowSurface: "default" });
  expect(flat(rowView()).backgroundColor).toBe(THEMES.light.surface);
  rerender({ rowSurface: "sunken" });
  expect(flat(rowView()).backgroundColor).toBe(THEMES.light.surfaceAlt);
});

it("reports crossing the open threshold once each way", () => {
  const armed = vi.fn();
  render({ onArmedChange: armed });
  act(() => {
    const { handlers } = pan();
    handlers.onStart!();
    handlers.onUpdate!({ translationX: -40, translationY: 0 });
    handlers.onUpdate!({ translationX: -70, translationY: 0 });
    handlers.onUpdate!({ translationX: -90, translationY: 0 });
    handlers.onUpdate!({ translationX: -30, translationY: 0 });
  });
  expect(armed.mock.calls).toEqual([[true], [false]]);
});

it("keeps a sheet body from dragging once the row drag starts", () => {
  const keepScroll = vi.fn();
  render({}, { keepScroll });
  act(() => pan().handlers.onStart!());
  expect(keepScroll).toHaveBeenCalledOnce();
});

it("reports a failed action after its row was removed or its view took another row", async () => {
  const failure = new Error("offline");
  let fail!: (error: Error) => void;
  const onError = vi.fn(), close = vi.fn();
  const pending = () => new Promise<void>((_resolve, reject) => { fail = reject; });
  render({ rowId: "a", openRowId: "a", onAction: pending, onError, onOpenRowChange: close });
  act(() => tiles()[0]!.props.onPress());
  act(() => tree!.unmount()); tree = undefined;
  await act(async () => { fail(failure); });
  expect(onError).toHaveBeenCalledExactlyOnceWith(failure);

  render({ rowId: "a", openRowId: "a", onAction: pending, onError, onOpenRowChange: close });
  act(() => tiles()[0]!.props.onPress());
  const other = vi.fn();
  rerender({ rowId: "b", openRowId: "b", onError: other, onOpenRowChange: close });
  close.mockClear();
  await act(async () => { fail(failure); });
  // The press's own callback hears it; the row now in the view is neither told nor closed.
  expect(onError).toHaveBeenCalledTimes(2);
  expect(other).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});
