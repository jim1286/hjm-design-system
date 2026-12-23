import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { useLayoutEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { TimePicker, type TimePickerProps } from "../src/time-picker.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Sheet } from "../src/overlays.js";
import { Button } from "../src/actions.js";
import { createHostNodeMock } from "./host-node-mock.js";
// Proof marker read by evidence.test.ts for the native-actions claim.
// componentId: "time-picker"
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const labels = { label: "Time", hour: "Hour", minute: "Minute", placeholder: "Choose time", confirm: "Confirm", cancel: "Cancel" };
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); });
const render = (props: Partial<TimePickerProps> = {}) => act(() => {
  const ui = <HjmNativeProvider><TimePicker value="14:30" labels={labels} onValueChange={() => {}} {...props} /></HjmNativeProvider>;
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
  act(() => { tree = create(<HjmNativeProvider><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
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
    // Layout effects run after the commit and before the picker's own effects, the gap a fast native scroll lands in.
    useLayoutEffect(() => { if (value === "14:31") minutes().props.onScroll(at(32)); }, [value]);
    return <TimePicker presentation="inline" selectionStyle="wheel" value={value} labels={labels} onValueChange={next => { changed(next); setValue(next); }} />;
  }
  act(() => { tree = create(<HjmNativeProvider><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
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
  act(() => { tree = create(<HjmNativeProvider><Consumer /></HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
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

it("confirms during a glide by stopping the wheel on the time it sends", () => {
  const changed = vi.fn(), scrollTo = vi.fn();
  act(() => { tree = create(<HjmNativeProvider><TimePicker value="14:30" labels={labels} onValueChange={changed} /></HjmNativeProvider>, {
    createNodeMock: element => String(element.type) === "ScrollView" ? { ...createHostNodeMock(element), scrollTo } : createHostNodeMock(element),
  }); });
  press("Time, 14:30");
  const hours = () => tree!.root.findAllByType(ScrollView)[0]!;
  act(() => hours().props.onScrollBeginDrag());
  act(() => hours().props.onScrollEndDrag(release(12, 6.6, -2)));
  scrollTo.mockClear();
  act(() => {
    // The press is handled in the same batch as the last scroll event, before its render.
    const confirm = confirmButton();
    hours().props.onScroll(release(8.2));
    confirm.props.onPress();
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 8 * 44, animated: false });
    // Events the glide had already sent do not move the time again.
    hours().props.onScroll(release(7));
    hours().props.onMomentumScrollEnd(release(6));
  });
  expect(changed).toHaveBeenCalledExactlyOnceWith("08:30");
});

it("keeps both columns when they turn in the same batch", () => {
  const changed = vi.fn(); render({ onValueChange: changed }); press("Time, 14:30");
  const columns = tree!.root.findAllByType(ScrollView);
  act(() => {
    columns[0]!.props.onScrollBeginDrag(); columns[1]!.props.onScrollBeginDrag();
    columns[0]!.props.onScroll(release(9)); columns[1]!.props.onScroll(release(45));
  });
  act(() => confirmButton().props.onPress());
  expect(changed).toHaveBeenCalledExactlyOnceWith("09:45");
});
