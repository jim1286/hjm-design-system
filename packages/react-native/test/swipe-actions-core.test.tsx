// SwipeActionsCore: the same row as SwipeActions (swipe-actions.test.tsx has the reasons behind each behaviour), moved by
// React Native's Animated for a host without react-native-reanimated and react-native-worklets. Both throw when imported
// here, so a passing file also shows that nothing it loads asks for them.
//
// The Animated mock settles at once and has no native side: this proves the row's decisions and what it asks of the
// native driver, not the motion, nor how closely the row follows a finger (device check).
import type { ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Animated, StyleSheet } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { swipeActionsBehavior } from "@hjmds/design-contracts/components/swipe-actions";
import { HjmNativeProvider } from "../src/provider.js";
import { SheetScrollOwnershipContext } from "../src/internal/sheet-body-scroll.js";
import { SwipeActionsCore, type SwipeActionsProps } from "../src/swipe-actions-core.js";

type Handler = (...args: unknown[]) => void;
const state = vi.hoisted(() => ({ pans: [] as { config: Record<string, unknown>; handlers: Record<string, (...args: unknown[]) => void> }[] }));
vi.mock("react-native-reanimated", () => { throw new Error("react-native-reanimated was imported"); });
vi.mock("react-native-worklets", () => { throw new Error("react-native-worklets was imported"); });
vi.mock("react-native-gesture-handler", () => {
  const Pan = () => {
    const record = { config: {} as Record<string, unknown>, handlers: {} as Record<string, Handler> };
    state.pans.push(record);
    const gesture: Record<string, (...args: unknown[]) => unknown> = {};
    for (const method of ["runOnJS", "enabled", "maxPointers", "activeOffsetX", "failOffsetY"]) {
      gesture[method] = (value: unknown) => { record.config[method] = value; return gesture; };
    }
    for (const method of ["onStart", "onUpdate", "onEnd"]) {
      gesture[method] = (handler: unknown) => { record.handlers[method] = handler as Handler; return gesture; };
    }
    return gesture;
  };
  return { Gesture: { Pan }, GestureDetector: ({ children }: { children: ReactNode }) => children };
});
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let tree: ReactTestRenderer | undefined;
const spies = () => ({ timing: vi.spyOn(Animated, "timing"), spring: vi.spyOn(Animated, "spring") });
let ran: ReturnType<typeof spies>;
beforeEach(() => { state.pans.length = 0; ran = spies(); });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });
const lastTiming = () => ran.timing.mock.lastCall?.[1];
const lastSpring = () => ran.spring.mock.lastCall?.[1];

const actions = [{ id: "archive", label: "Archive" }, { id: "delete", label: "Delete", intent: "danger" as const }];
const base: SwipeActionsProps = {
  rowId: "row", label: "Row", actionsLabel: "More", openRowId: null, onOpenRowChange: () => undefined,
  actions, onAction: () => undefined, onError: () => undefined, children: "content",
};
type Options = Readonly<{ reduced?: boolean; direction?: "ltr" | "rtl"; keepScroll?: () => void }>;
const element = (props: Partial<SwipeActionsProps>, { reduced = false, direction = "ltr", keepScroll }: Options = {}) => {
  const row = <SwipeActionsCore {...base} {...props} />;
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
}
const rerender = (props: Partial<SwipeActionsProps>, options: Options = {}) => act(() => tree!.update(element(props, options)));
const pan = () => state.pans.at(-1)!;
const start = () => act(() => pan().handlers.onStart!());
const move = (translationX: number) => act(() => pan().handlers.onUpdate!({ translationX, translationY: 0 }));
const end = (velocityX = 0) => act(() => pan().handlers.onEnd!({ velocityX, velocityY: 0 }, true));
const drag = (dx: number, velocityX = 0) => { start(); move(dx); end(velocityX); };
const panel = () => tree!.root.find((node) => String(node.type) === "View" && flat(node).position === "absolute" && flat(node).width === 152);
const tiles = () => panel().findAll((node) => String(node.type) === "Pressable");
const more = () => tree!.root.find((node) => String(node.type) === "Pressable" && node.props.accessibilityLabel === "More");
const moving = () => tree!.root.findAll((node) => String(node.type) === "AnimatedView" && (flat(node).transform as Record<string, unknown>[] | undefined)?.[0]?.translateX !== undefined);
const rowView = () => moving()[0]!;
const shift = (node: ReactTestInstance) => (flat(node).transform as { translateX: unknown }[])[0]!.translateX;
type Mocked = { current: number; setValue(value: number): void };
/** The offset itself: what moves the row in LTR, what holds its content in RTL. */
const offset = () => shift(rowView()) as Mocked;

it("takes the pan's events on the JS thread and leaves the vertical yield to native", () => {
  render();
  expect(pan().config).toEqual({ runOnJS: true, enabled: true, maxPointers: 1, activeOffsetX: [-12, 12], failOffsetY: [-12, 12] });
});

it("follows the finger, on whole pixels, and holds the content in place with the opposite move", () => {
  render();
  start();
  move(-40.4);
  expect(offset().current).toBe(-40);
  expect(moving()).toHaveLength(2);
  expect(shift(moving()[1]!)).toEqual({ __animatedMultiply: [offset(), -1] });
});

it("decides from where the row is let go, and drops a speed that points away from there", () => {
  const change = vi.fn(), action = vi.fn();
  render({ onOpenRowChange: change, onAction: action });
  drag(-50, -3000);
  expect(change).not.toHaveBeenCalled();
  expect(lastSpring()).toMatchObject({ toValue: 0, velocity: 0, overshootClamping: true, useNativeDriver: true });
  drag(-70, -500);
  expect(change).toHaveBeenLastCalledWith("row");
  expect(lastSpring()).toMatchObject({ toValue: -152, velocity: -500, ...swipeActionsBehavior.settle });
  drag(-400, -3000);
  expect(action).not.toHaveBeenCalled();
});

it("takes over a row that is still settling from where it is, and ignores what the stopped animation reports later", () => {
  render();
  ran.spring.mockImplementation(() => ({ start: () => undefined, stop: () => undefined, reset: () => undefined }) as never);
  drag(-70);
  const native = offset();
  act(() => native.setValue(-100)); // Native's report on the way to -152.
  start();
  act(() => native.setValue(-130));
  move(-10);
  expect(native.current).toBe(-110);
});

it("mirrors under RTL: tiles on the left, opened by a drag to the right", () => {
  const change = vi.fn();
  render({ onOpenRowChange: change }, { direction: "rtl" });
  expect(flat(panel())).toMatchObject({ left: 0, direction: "rtl" });
  expect(shift(rowView())).toEqual({ __animatedMultiply: [shift(moving()[1]!), -1] });
  drag(-70);
  expect(change).not.toHaveBeenCalled();
  drag(70, 500);
  expect(change).toHaveBeenLastCalledWith("row");
  expect(lastSpring()).toMatchObject({ toValue: -152, velocity: -500 });
});

it("hides closed tiles from assistive tech and touches, and shows them as buttons once the row is open", () => {
  render();
  expect(panel().props).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", pointerEvents: "none" });
  rerender({ openRowId: "row" });
  expect(panel().props).toMatchObject({ accessibilityElementsHidden: false, pointerEvents: "auto" });
  expect(tiles().map((tile) => [tile.props.accessibilityRole, tile.props.accessibilityLabel])).toEqual([["button", "Archive"], ["button", "Delete"]]);
  expect(flat(tiles()[1]!).backgroundColor).toBe(THEMES.light.dangerFill);
});

it("opens and closes from the more button, on the native driver, once per press", () => {
  const change = vi.fn();
  render({ onOpenRowChange: change });
  act(() => more().props.onPress());
  expect(change).toHaveBeenLastCalledWith("row");
  expect(lastTiming()).toMatchObject({ toValue: -152, duration: swipeActionsBehavior.open.duration, useNativeDriver: true });
  // The list's echo of the open row does not start the same animation again.
  rerender({ onOpenRowChange: change, openRowId: "row" });
  expect(ran.timing).toHaveBeenCalledOnce();
  expect(more().props.accessibilityState).toMatchObject({ expanded: true });
  act(() => more().props.onPress());
  expect(change).toHaveBeenLastCalledWith(null);
  expect(lastTiming()).toMatchObject({ toValue: 0, duration: swipeActionsBehavior.close.duration });
});

it("closes when another row opens", () => {
  render({ openRowId: "row" });
  ran.timing.mockClear();
  rerender({ openRowId: "other" });
  expect(ran.timing).toHaveBeenCalledOnce();
  expect(lastTiming()).toMatchObject({ toValue: 0 });
  expect(offset().current).toBe(0);
});

it("offers the actions as accessibility actions that run once and not again while pending", async () => {
  let finish!: () => void;
  const action = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  const change = vi.fn();
  render({ onAction: action, onOpenRowChange: change, openRowId: "row" });
  expect(more().props.accessibilityActions).toEqual([{ name: "archive", label: "Archive" }, { name: "delete", label: "Delete" }]);
  act(() => more().props.onAccessibilityAction({ nativeEvent: { actionName: "delete" } }));
  act(() => tiles()[0]!.props.onPress());
  expect(action).toHaveBeenCalledExactlyOnceWith("delete");
  await act(async () => { finish(); });
  expect(change).toHaveBeenCalledExactlyOnceWith(null);
});

it("starts a recycled view closed, on a value the earlier row's animation cannot move, and ignores that row's completion", async () => {
  let complete!: () => void;
  const close = vi.fn();
  render({ rowId: "a", openRowId: "a", onAction: () => new Promise<void>((resolve) => { complete = resolve; }), onOpenRowChange: close });
  const earlier = offset();
  expect(earlier.current).toBe(-152);
  act(() => tiles()[0]!.props.onPress());
  rerender({ rowId: "b", openRowId: null, onOpenRowChange: close });
  expect(offset()).not.toBe(earlier);
  expect(offset().current).toBe(0);
  close.mockClear();
  await act(async () => { complete(); });
  expect(close).not.toHaveBeenCalled();
});

it("releases the open row when its own action removed it, and still reports that action's failure", async () => {
  const failure = new Error("offline");
  let fail!: (error: Error) => void;
  const onError = vi.fn(), close = vi.fn();
  render({ openRowId: "row", onAction: () => new Promise<void>((_resolve, reject) => { fail = reject; }), onError, onOpenRowChange: close });
  act(() => tiles()[1]!.props.onPress());
  act(() => tree!.unmount()); tree = undefined;
  expect(close).toHaveBeenCalledExactlyOnceWith(null);
  await act(async () => { fail(failure); });
  expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
});

it("turns the drag off under reduced motion and jumps from the more button without motion", () => {
  render({}, { reduced: true });
  expect(pan().config.enabled).toBe(false);
  act(() => more().props.onPress());
  expect(offset().current).toBe(-152);
  expect(ran.timing).not.toHaveBeenCalled();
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
  rerender({ rowSurface: "sunken" });
  expect(flat(rowView()).backgroundColor).toBe(THEMES.light.surfaceAlt);
});

it("reports crossing the open threshold once each way, and keeps a sheet body from dragging along", () => {
  const armed = vi.fn(), keepScroll = vi.fn();
  render({ onArmedChange: armed }, { keepScroll });
  start();
  for (const dx of [-40, -70, -90, -30]) move(dx);
  expect(armed.mock.calls).toEqual([[true], [false]]);
  expect(keepScroll).toHaveBeenCalledOnce();
});
