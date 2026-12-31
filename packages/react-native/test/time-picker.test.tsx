import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { createRef, useEffect, useLayoutEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { TimePicker, type TimePickerHandle, type TimePickerProps } from "../src/time-picker.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Sheet } from "../src/overlays.js";
import { Button } from "../src/actions.js";
import { createHostNodeMock } from "./host-node-mock.js";
// Proof marker read by evidence.test.ts for the native-actions claim.
// componentId: "time-picker"
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// These tests turn wheels with motion on. Unset, the provider reads as reduced until the OS answers, a promise later.
const labels = { label: "Time", hour: "Hour", minute: "Minute", placeholder: "Choose time", confirm: "Confirm", cancel: "Cancel" };
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); });
const render = (props: Partial<TimePickerProps> = {}) => act(() => {
  const ui = <HjmNativeProvider reducedMotion={false}><TimePicker value="14:30" labels={labels} onValueChange={() => {}} {...props} /></HjmNativeProvider>;
  if (tree) tree.update(ui); else tree = create(ui, { createNodeMock: createHostNodeMock });
});
const option = (label: string) => tree!.root.findAllByType(Pressable).find(n => n.props.accessibilityLabel === label)!;
const press = (label: string) => act(() => option(label).props.onPress());
it("time-picker keeps one sheet open for both columns and commits midnight only on confirmation", () => {
  const changed = vi.fn(); render({ onValueChange: changed }); press("Time, 14:30");
  press("00 Hour"); press("00 Minute"); expect(changed).not.toHaveBeenCalled();
  expect(tree!.root.findByType(Sheet).props.open).toBe(true);
  act(() => tree!.root.findAllByType(Button).find(n => n.props.children === "Confirm")!.props.onPress());
  expect(changed).toHaveBeenLastCalledWith("00:00"); expect(tree!.root.findByType(Sheet).props.open).toBe(false);
});
it("time-picker discards edits on dismissal and resets to the latest external value", () => {
  vi.useFakeTimers(); const changed = vi.fn(); render({ onValueChange: changed }); press("Time, 14:30"); press("23 Hour");
  act(() => tree!.root.findByType(Sheet).props.onOpenChange(false)); act(() => { vi.runAllTimers(); }); press("Time, 14:30"); act(() => { vi.runAllTimers(); });
  expect(option("14 Hour").props.accessibilityState.checked).toBe(true); expect(changed).not.toHaveBeenCalled();
  render({ value: "09:15", onValueChange: changed }); expect(option("09 Hour").props.accessibilityState.checked).toBe(true);
});
it("time-picker exposes radio checked/disabled state and preserves partial inline edits", () => {
  const changed = vi.fn();
  function Consumer() { const [value, setValue] = useState<string | null>(null); return <TimePicker presentation="inline" value={value} labels={labels} minuteStep={15} isTimeUnavailable={v => v === "00:15"} onValueChange={v => { changed(v); setValue(v); }} />; }
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
  press("00 Hour"); expect(changed).toHaveBeenLastCalledWith(null);
  expect(option("15 Minute").props.accessibilityState.disabled).toBe(true); press("15 Minute"); expect(changed).toHaveBeenCalledTimes(1);
  press("00 Minute"); expect(changed).toHaveBeenLastCalledWith("00:00");
  expect(option("00 Minute").props.accessibilityRole).toBe("radio"); expect(option("00 Minute").props.accessibilityState.checked).toBe(true);
  expect(tree!.root.findAllByType(ScrollView).every(n => n.props.nestedScrollEnabled)).toBe(true);
});
it.each(["disabled", "readOnly"] as const)("time-picker dismisses an open field when %s changes", state => {
  const changed = vi.fn(); render({ onValueChange: changed }); press("Time, 14:30");
  render({ [state]: true, onValueChange: changed }); expect(tree!.root.findByType(Sheet).props.open).toBe(false); expect(changed).not.toHaveBeenCalled();
});
it.each(["light", "dark"] as const)("time-picker renders inline in %s RTL without adding a nested sheet", theme => {
  act(() => { tree = create(<HjmNativeProvider theme={theme} direction="rtl" reducedMotion><TimePicker presentation="inline" value="14:30" labels={labels} onValueChange={() => {}} /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
  expect(tree!.root.findAllByType(Sheet)).toHaveLength(0); expect(option("14 Hour").props.accessibilityState.checked).toBe(true);
});

it("wheel exposes adjustable columns and skips unavailable values without confirming", () => {
  const changed = vi.fn();
  render({ selectionStyle: "wheel", presentation: "inline", minuteStep: 15, isTimeUnavailable: value => value.endsWith(":15"), onValueChange: changed });
  const minute = () => tree!.root.findAllByType(View).find(node => node.props.accessibilityRole === "adjustable" && node.props.accessibilityLabel === "Minute")!;
  expect(changed).not.toHaveBeenCalled();
  act(() => minute().props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
  expect(changed).toHaveBeenLastCalledWith("14:00");
  expect(minute().props.accessibilityValue.text).toBe("00 Minute");
  act(() => minute().props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
  expect(changed).toHaveBeenLastCalledWith("14:30");
  expect(tree!.root.findAllByType(ScrollView)[1]!.props.snapToOffsets).toEqual([0, 88, 132]);
  render({ selectionStyle: "wheel", presentation: "inline", readOnly: true, onValueChange: changed });
  changed.mockClear();
  act(() => minute().props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
  expect(changed).not.toHaveBeenCalled();
  expect(tree!.root.findAllByType(ScrollView)[1]!.props.scrollEnabled).toBe(false);
});

it.each(["wheel", "list"] as const)("a %s column keeps the finger that is down on it", selectionStyle => {
  render({ selectionStyle, presentation: "inline" });
  // The scroll events of the other column's glide make a ScrollView around both ask for this touch; with it, iOS would not
  // let this column start its drag. The rows and the space around them both refuse.
  expect(option("30 Minute").props.cancelable).toBe(false);
  const holders = tree!.root.findAllByType(View).filter(node => node.props.onResponderTerminationRequest?.() === false && node.props.onStartShouldSetResponder?.() === true);
  expect(holders.length).toBeGreaterThanOrEqual(2);
});

it.each(["wheel", "list"] as const)("a drag of a %s column does not choose the row it started on", selectionStyle => {
  const changed = vi.fn();
  render({ selectionStyle, presentation: "inline", minuteStep: 15, onValueChange: changed });
  const row = () => option("45 Minute");
  const column = () => tree!.root.findAllByType(ScrollView)[1]!;
  const holder = () => column().findAllByType(View).find(node => node.props.onTouchStart && node.props.onResponderTerminationRequest)!;
  act(() => holder().props.onTouchStart({ nativeEvent: { touches: [{}] } }));
  act(() => column().props.onScrollBeginDrag());
  act(() => row().props.onPress());
  expect(changed).not.toHaveBeenCalled();
  act(() => holder().props.onTouchEnd({ nativeEvent: { touches: [] } }));
  // Without a touch of its own, as VoiceOver presses it.
  act(() => row().props.onPress());
  expect(changed).toHaveBeenLastCalledWith("14:45");
});

it("a wheel on its first or last row is not at the end of its scroll range", () => {
  render({ selectionStyle: "wheel", presentation: "inline" });
  // At the end, iOS gives a pull outwards to the scroller around the wheel.
  for (const wheel of tree!.root.findAllByType(ScrollView)) expect(wheel.props.contentInset).toEqual({ top: 1, bottom: 1 });
});

it("wheel preserves an empty draft and ignores initial scroll callbacks", () => {
  const changed = vi.fn();
  render({ value: null, presentation: "inline", selectionStyle: "wheel", onValueChange: changed });
  const scroll = tree!.root.findAllByType(ScrollView)[0]!;
  act(() => scroll.props.onScroll({ nativeEvent: { contentOffset: { y: 0 } } }));
  act(() => scroll.props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { y: 0 } } }));
  expect(changed).not.toHaveBeenCalled();
  press("00 Hour");
  expect(changed).toHaveBeenLastCalledWith(null);
  expect(option("00 Hour").props.accessibilityState.checked).toBe(true);
});

it("wheel keeps native momentum active through draft echoes and settles before confirmation", () => {
  const changed = vi.fn();
  render({ selectionStyle: "wheel", minuteStep: 15, onValueChange: changed });
  press("Time, 14:30");
  const hours = () => tree!.root.findAllByType(ScrollView)[0]!;
  act(() => hours().props.onScrollBeginDrag());
  act(() => hours().props.onScroll({ nativeEvent: { contentOffset: { y: 23 * 44 } } }));
  expect(option("23 Hour").props.accessibilityState.checked).toBe(true);
  act(() => hours().props.onScrollEndDrag({ nativeEvent: { contentOffset: { y: 23 * 44 }, velocity: { y: 1 } } }));
  expect(changed).not.toHaveBeenCalled();
  act(() => hours().props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { y: 23 * 44 } } }));
  const confirm = tree!.root.findAllByType(Button).find(node => node.props.children === "Confirm")!;
  expect(confirm.props.disabled).toBe(false);
  act(() => confirm.props.onPress());
  expect(changed).toHaveBeenLastCalledWith("23:30");
});

it("a fast wheel keeps following when the next value is sent before the last echo is handled", () => {
  const changed = vi.fn();
  const minutes = () => tree!.root.findAllByType(ScrollView)[1]!;
  const at = (minute: number) => ({ nativeEvent: { contentOffset: { y: minute * 44 } } });
  function Consumer() {
    const [value, setValue] = useState<string | null>("14:30");
    // The scroll lands inside the commit that echoes 31, before the picker renders again.
    useLayoutEffect(() => { if (value === "14:31") minutes().props.onScroll(at(32)); }, [value]);
    return <TimePicker presentation="inline" selectionStyle="wheel" value={value} labels={labels} onValueChange={next => { changed(next); setValue(next); }} />;
  }
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScroll(at(31)));
  expect(option("32 Minute").props.accessibilityState.checked).toBe(true);
  act(() => minutes().props.onScroll(at(37)));
  act(() => minutes().props.onMomentumScrollEnd(at(37)));
  expect(changed).toHaveBeenLastCalledWith("14:37");
  expect(option("37 Minute").props.accessibilityState.checked).toBe(true);
});
it("time-picker opens with the handle alone, as DatePicker, and stays closable by a screen reader", () => {
  vi.useFakeTimers(); render();
  // The backdrop and the handle are both buttons named by the cancel label.
  for (const index of [0, 1]) {
    press("Time, 14:30");
    expect(tree!.root.findByType(Sheet).props.showClose).toBeUndefined();
    const close = tree!.root.findAllByType(Pressable).filter(n => n.props.accessibilityLabel === "Cancel");
    expect(close.map(n => n.props.accessibilityRole)).toEqual(["button", "button"]);
    act(() => close[index]!.props.onPress()); expect(tree!.root.findByType(Sheet).props.open).toBe(false);
    act(() => { vi.runAllTimers(); });
  }
});

const wheels = () => tree!.root.findAllByType(View).filter(node => node.props.accessibilityRole === "adjustable");
const centres = () => tree!.root.findAllByType(View).filter(node => node.props.pointerEvents === "none" && (node.props.style as { zIndex?: number } | undefined)?.zIndex === 1);
const confirmButton = () => tree!.root.findAllByType(Button).find(node => node.props.children === "Confirm")!;
const release = (from: number, target?: number, velocity = 1.2) => ({ nativeEvent: { contentOffset: { x: 0, y: from * 44 }, velocity: { x: 0, y: velocity }, ...(target === undefined ? {} : { targetContentOffset: { x: 0, y: target * 44 } }) } });

it("turns to choose by default, and keeps the tapped list on request", () => {
  render({ presentation: "inline" });
  expect(wheels()).toHaveLength(2);
  render({ presentation: "inline", selectionStyle: "list" });
  expect(wheels()).toHaveLength(0);
});

it("opens an empty field on the current time and sends it only on confirmation", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 23, 14, 37) });
  const changed = vi.fn();
  render({ value: null, minuteStep: 15, onValueChange: changed });
  press("Time, Choose time");
  expect(option("14 Hour").props.accessibilityState.checked).toBe(true);
  expect(option("30 Minute").props.accessibilityState.checked).toBe(true);
  expect(centres()).toHaveLength(2);
  expect(changed).not.toHaveBeenCalled();
  act(() => confirmButton().props.onPress());
  expect(changed).toHaveBeenCalledExactlyOnceWith("14:30");
});

it("frames a column only once it holds a time", () => {
  render({ value: null, presentation: "inline" });
  expect(centres()).toHaveLength(0);
  press("09 Hour");
  expect(centres()).toHaveLength(1);
  render({ value: "09:31", minuteStep: 15, presentation: "inline" });
  expect(centres()).toHaveLength(1);
});

it("names the row in the frame through a glide, whatever target the drag reported", () => {
  const changed = vi.fn();
  function Consumer() { const [value, setValue] = useState<string | null>("14:30"); return <TimePicker presentation="inline" value={value} labels={labels} onValueChange={next => { changed(next); setValue(next); }} />; }
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
  const minutes = () => tree!.root.findAllByType(ScrollView)[1]!;
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScroll(release(33)));
  // iOS may report the target before it snaps: 43.4 rounds to 43, but a glide this way stops on the next row, 44.
  act(() => minutes().props.onScrollEndDrag(release(33, 43.4)));
  expect(changed).toHaveBeenLastCalledWith("14:33");
  act(() => minutes().props.onScroll(release(40)));
  expect(changed).toHaveBeenLastCalledWith("14:40");
  act(() => minutes().props.onScroll(release(43.8)));
  act(() => minutes().props.onMomentumScrollEnd(release(44)));
  expect(changed.mock.calls.map(([time]) => time)).toEqual(["14:33", "14:40", "14:44"]);
  expect(option("44 Minute").props.accessibilityState.checked).toBe(true);
});

it("confirms only once the glide has stopped, on the row it stopped on", () => {
  const changed = vi.fn();
  render({ onValueChange: changed });
  press("Time, 14:30");
  const hours = () => tree!.root.findAllByType(ScrollView)[0]!;
  act(() => hours().props.onScrollBeginDrag());
  act(() => hours().props.onScrollEndDrag(release(12, 6.6, -2)));
  act(() => hours().props.onScroll(release(8.2)));
  act(() => { confirmButton().props.onPress(); confirmButton().props.onPress(); });
  expect(changed).not.toHaveBeenCalled();
  act(() => hours().props.onScroll(release(6.2)));
  act(() => hours().props.onMomentumScrollEnd(release(6)));
  expect(changed).toHaveBeenCalledExactlyOnceWith("06:30");
  expect(tree!.root.findByType(Sheet).props.open).toBe(false);
});

it("waits for both columns when they turn in the same batch", () => {
  const changed = vi.fn(); render({ onValueChange: changed }); press("Time, 14:30");
  const column = (index: number) => tree!.root.findAllByType(ScrollView)[index]!;
  act(() => {
    column(0).props.onScrollBeginDrag(); column(1).props.onScrollBeginDrag();
    column(0).props.onScroll(release(9)); column(1).props.onScroll(release(45));
    // The host reports each drag's end before its glide's; without it the finger is still down and no end counts.
    column(0).props.onScrollEndDrag(release(9)); column(1).props.onScrollEndDrag(release(45));
  });
  act(() => confirmButton().props.onPress());
  act(() => column(0).props.onMomentumScrollEnd(release(9)));
  expect(changed).not.toHaveBeenCalled();
  act(() => column(1).props.onMomentumScrollEnd(release(46)));
  expect(changed).toHaveBeenCalledExactlyOnceWith("09:46");
});

const finger = { nativeEvent: { touches: [{}] } };
const inline = (props: Partial<TimePickerProps> = {}) => {
  const handle = createRef<TimePickerHandle>(), scrollTo = vi.fn();
  const element = (more: Partial<TimePickerProps> = {}) => <HjmNativeProvider reducedMotion={false}><TimePicker ref={handle} presentation="inline" value="14:30" labels={labels} onValueChange={() => {}} {...props} {...more} /></HjmNativeProvider>;
  act(() => { tree = create(element(), { createNodeMock: node => String(node.type) === "ScrollView" ? { ...createHostNodeMock(node), scrollTo } : createHostNodeMock(node) }); });
  scrollTo.mockClear();
  return { handle, scrollTo, minutes: () => tree!.root.findAllByType(ScrollView)[1]!, update: (more: Partial<TimePickerProps>) => act(() => tree!.update(element(more))) };
};

it("settle answers at rest, and gives a form the row an inline wheel stops on", async () => {
  const changed = vi.fn(), { handle, minutes } = inline({ onValueChange: changed });
  await expect(handle.current!.settle()).resolves.toBe("14:30");
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33, 43.4)));
  const first = handle.current!.settle();
  await expect(handle.current!.settle()).resolves.toBeNull();
  act(() => minutes().props.onMomentumScrollEnd(release(44)));
  await expect(first).resolves.toBe("14:44");
  expect(changed).toHaveBeenLastCalledWith("14:44");
});

it("settle gives nothing once the wheel is touched again, locked or removed", async () => {
  const { handle, minutes, update } = inline();
  const turn = () => { act(() => minutes().props.onScrollBeginDrag()); act(() => minutes().props.onScrollEndDrag(release(33, 43.4))); };
  turn();
  const touched = handle.current!.settle();
  act(() => minutes().props.onTouchStart(finger));
  await expect(touched).resolves.toBeNull();
  turn();
  const locked = handle.current!.settle();
  update({ disabled: true });
  await expect(locked).resolves.toBeNull();
  update({ disabled: false });
  turn();
  const removed = handle.current!.settle();
  act(() => tree!.unmount()); tree = undefined;
  await expect(removed).resolves.toBeNull();
});

it("settle does not wait for a momentum event iOS never sends", async () => {
  const { handle, minutes } = inline();
  act(() => minutes().props.onScrollBeginDrag());
  // Released with speed at the last row: the target lies past the end, so nothing glides.
  act(() => minutes().props.onScrollEndDrag(release(59, 63)));
  await expect(handle.current!.settle()).resolves.toBe("14:59");
});

it("sends a glide a finger caught between rows on to the nearest one before it counts as stopped", async () => {
  const { handle, scrollTo, minutes } = inline();
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33, 43.4)));
  act(() => minutes().props.onScroll(release(37.3)));
  act(() => minutes().props.onTouchStart(finger));
  act(() => minutes().props.onTouchEnd());
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 37 * 44, animated: true });
  const settled = vi.fn(), waiting = handle.current!.settle().then(settled);
  act(() => minutes().props.onMomentumScrollEnd(release(37.3)));
  await Promise.resolve();
  expect(settled).not.toHaveBeenCalled();
  act(() => minutes().props.onMomentumScrollEnd(release(37)));
  await waiting;
  expect(settled).toHaveBeenCalledExactlyOnceWith("14:37");
});

it("does not end a new drag on the end the previous glide reports late", async () => {
  const { handle, minutes } = inline();
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33)));
  act(() => minutes().props.onScroll(release(36)));
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onMomentumScrollEnd(release(36)));
  act(() => minutes().props.onScroll(release(39)));
  act(() => minutes().props.onScrollEndDrag(release(39)));
  const settled = handle.current!.settle();
  act(() => minutes().props.onMomentumScrollEnd(release(41)));
  await expect(settled).resolves.toBe("14:41");
});

it("waits for the next row when a slow release beside a row reports the target before snapping", async () => {
  const { handle, minutes } = inline();
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33.01, 33.01, 0.1)));
  const settled = handle.current!.settle();
  act(() => minutes().props.onMomentumScrollEnd(release(34)));
  await expect(settled).resolves.toBe("14:34");
});

it("drops a waiting confirmation when the time is set from outside", async () => {
  const { handle, minutes, update } = inline();
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33, 43.4)));
  const settled = handle.current!.settle();
  update({ value: "09:15" });
  await expect(settled).resolves.toBeNull();
  await expect(handle.current!.settle()).resolves.toBe("09:15");
});

// 2026-12-23 Choose Window: a 19:08 preset pressed during a glide was saved as 19:45.
it("never mixes a passing row into a time set from outside, not even right after that commit", () => {
  const changed = vi.fn();
  let preset!: (value: string) => void;
  const minutes = () => tree!.root.findAllByType(ScrollView)[1]!;
  function Consumer() {
    const [value, setValue] = useState<string | null>("14:30");
    preset = setValue;
    // Runs after the picker took the value and before anything it scheduled: where a queued scroll event landed.
    useEffect(() => { if (value === "19:08") minutes().props.onScroll(release(45)); }, [value]);
    return <TimePicker presentation="inline" value={value} labels={labels} onValueChange={next => { changed(next); setValue(next); }} />;
  }
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33)));
  act(() => minutes().props.onScroll(release(44)));
  expect(changed).toHaveBeenLastCalledWith("14:44");
  changed.mockClear();
  act(() => preset("19:08"));
  act(() => minutes().props.onMomentumScrollEnd(release(46)));
  expect(changed).not.toHaveBeenCalled();
  expect(option("19 Hour").props.accessibilityState.checked).toBe(true);
  expect(option("08 Minute").props.accessibilityState.checked).toBe(true);
});

it("stops a turning column whose value the outside time happens to keep", async () => {
  const changed = vi.fn(), { handle, scrollTo, minutes, update } = inline({ onValueChange: changed });
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(30, 43.4)));
  update({ value: "19:30" });
  expect(scrollTo.mock.calls).toEqual([[{ y: 19 * 44, animated: false }], [{ y: 30 * 44, animated: false }]]);
  act(() => minutes().props.onScroll(release(38)));
  await expect(handle.current!.settle()).resolves.toBe("19:30");
  // Should the host glide on regardless, its end brings the wheel back.
  act(() => minutes().props.onMomentumScrollEnd(release(43)));
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 30 * 44, animated: false });
  expect(scrollTo).toHaveBeenCalledTimes(3);
  expect(changed).not.toHaveBeenCalled();
});

it("returns a wheel still under the finger to the outside time on release, and takes the next drag", () => {
  const changed = vi.fn(), { scrollTo, minutes, update } = inline({ onValueChange: changed });
  act(() => minutes().props.onScrollBeginDrag());
  update({ value: "09:15" });
  scrollTo.mockClear();
  act(() => minutes().props.onScroll(release(20)));
  act(() => minutes().props.onScrollEndDrag(release(21, 21, 0)));
  expect(changed).not.toHaveBeenCalled();
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 15 * 44, animated: false });
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScroll(release(17)));
  expect(changed).toHaveBeenCalledExactlyOnceWith("09:17");
});

// Android goes on with the animated scroll of a pressed row after a plain scrollTo, and reports no momentum end for it.
it("puts a wheel back that an animated move carries past a time set from outside", () => {
  const changed = vi.fn(), { scrollTo, minutes, update } = inline({ onValueChange: changed });
  press("40 Minute");
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 40 * 44, animated: true });
  update({ value: "15:10" });
  changed.mockClear(); scrollTo.mockClear();
  act(() => minutes().props.onScroll(release(35)));
  expect(scrollTo).not.toHaveBeenCalled();
  act(() => minutes().props.onScroll(release(40)));
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 10 * 44, animated: false });
  act(() => minutes().props.onScroll(release(10)));
  expect(scrollTo).toHaveBeenCalledOnce();
  expect(changed).not.toHaveBeenCalled();
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScroll(release(40)));
  expect(changed).toHaveBeenCalledExactlyOnceWith("15:40");
});

it("keeps what is left of a turn out of a second time from outside too", () => {
  const changed = vi.fn(), { scrollTo, minutes, update } = inline({ onValueChange: changed });
  act(() => minutes().props.onScrollBeginDrag());
  act(() => minutes().props.onScrollEndDrag(release(33, 43.4)));
  update({ value: "19:30" });
  update({ value: "20:15" });
  scrollTo.mockClear();
  act(() => minutes().props.onMomentumScrollEnd(release(43)));
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 15 * 44, animated: false });
  expect(changed).not.toHaveBeenCalled();
});
