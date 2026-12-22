import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import type { ReactElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { numberFieldRecipe } from "@hjmds/design-contracts/components/number-field";
import { opacity, pressFeedback, pressScale } from "@hjmds/design-contracts/foundations";
import { Button, IconButton } from "../src/actions.js";
import { Combobox, Field } from "../src/forms.js";
import { RadioGroup, Switch, TextField } from "../src/inputs.js";
import { NumberField } from "../src/number-field.js";
import { HjmNativeProvider } from "../src/provider.js";
import { pressableScale, pressableStyle } from "./pressable-surface.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });
const render = (node: ReactElement, options: { reducedMotion?: boolean; nodeMock?: (element: ReactElement) => unknown } = {}) => {
  const ui = <HjmNativeProvider theme="light" textScale={1} reducedMotion={options.reducedMotion ?? false}>{node}</HjmNativeProvider>;
  act(() => { if (tree) tree.update(ui); else tree = create(ui, options.nodeMock ? { createNodeMock: options.nodeMock } : undefined); });
  return tree!.root;
};
const press = { nativeEvent: { pageX: 0, pageY: 0 } };
const named = (root: ReactTestInstance, label: string) => root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === label)!;
const ringColor = (root: ReactTestInstance) => {
  const ring = root.findAllByProps({ testID: "hjm-field-state-ring" })[0];
  return ring && (StyleSheet.flatten(ring.props.style) as { borderColor?: string }).borderColor;
};

it("shrinks the face of a pressed control and never its touch target", () => {
  const root = render(<><Button>저장</Button><Button fullWidth>모두 저장</Button><IconButton label="닫기"><View /></IconButton></>);
  for (const [label, scale] of [["저장", pressScale.control], ["모두 저장", pressScale.wide], ["닫기", pressScale.icon]] as const) {
    const control = named(root, label);
    const target = StyleSheet.flatten(control.props.style({ pressed: true }));
    act(() => control.props.onPressIn(press));
    expect(pressableScale(control)).toBe(scale);
    expect(pressableStyle(control).opacity).toBe(opacity.pressed);
    expect(StyleSheet.flatten(control.props.style({ pressed: true }))).toEqual(target);
    act(() => control.props.onPressOut(press));
    expect(pressableScale(control)).toBe(1);
  }
});

it("keeps only the colour answer with pressMotion none or reduced motion, and none while pending", () => {
  const springs = vi.spyOn(Animated, "spring");
  for (const [node, reducedMotion, pressed] of [
    [<Button key="n" pressMotion="none">저장</Button>, false, opacity.pressed],
    [<Button key="r">저장</Button>, true, opacity.pressed],
    [<Button key="l" loading>저장</Button>, false, 1],
  ] as const) {
    const control = named(render(node, { reducedMotion }), "저장");
    act(() => control.props.onPressIn(press));
    expect(pressableStyle(control).opacity).toBe(pressed);
    expect(pressableScale(control)).toBe(1);
    act(() => control.props.onPressOut(press));
  }
  expect(springs).not.toHaveBeenCalled();
});

it("lets a card in a scroller go once the finger travels", () => {
  const root = render(<RadioGroup accessibilityLabel="배송" items={[{ value: "a", label: "일반" }]} value={null} />);
  const card = named(root, "일반");
  expect(card.props.unstable_pressDelay).toBe(pressFeedback.scrollDelay);
  act(() => { card.props.onTouchStart(press); card.props.onPressIn(press); });
  expect(pressableScale(card)).toBe(pressScale.surface);
  act(() => card.props.onTouchMove({ nativeEvent: { pageX: 0, pageY: pressFeedback.cancelDistance + 1 } }));
  expect(pressableScale(card)).toBe(1);
});

it("repeats a held stepper faster until the finger lifts or the value ends", () => {
  const { delay, interval, fastestInterval } = numberFieldRecipe.stepper.hold;
  const changed = vi.fn();
  const root = render(<NumberField label="수" min={0} max={30} defaultValue={0} incrementLabel="더하기" decrementLabel="빼기" onValueChange={changed} />);
  const plus = () => named(root, "더하기");
  const value = () => Number(root.findByType(TextInput).props.value);
  act(() => plus().props.onPressIn(press));
  act(() => { vi.advanceTimersByTime(delay - 1); });
  expect(value()).toBe(0);
  act(() => { vi.advanceTimersByTime(1); });
  expect(value()).toBe(1);
  act(() => { vi.advanceTimersByTime(interval); });
  expect(value()).toBe(2);
  // Lifting ends it, and the press that comes with the lift is not one more step.
  act(() => { plus().props.onPressOut(press); plus().props.onPress(); });
  act(() => { vi.advanceTimersByTime(1000); });
  expect(value()).toBe(2);
  act(() => { plus().props.onPressIn(press); plus().props.onPressOut(press); plus().props.onPress(); });
  expect(value()).toBe(3);
  act(() => { vi.runOnlyPendingTimers(); });
  act(() => plus().props.onPressIn(press));
  for (let step = 0; step < 100; step++) act(() => { vi.advanceTimersByTime(fastestInterval); });
  expect(value()).toBe(30);
  expect(plus().props.disabled).toBe(true);
  expect(changed).toHaveBeenCalledTimes(30);
  // No release arrives from a button that disabled itself; the other direction still answers one press.
  act(() => named(root, "빼기").props.onPress());
  act(() => plus().props.onPress());
  expect(value()).toBe(30);
});

it("moves the Switch thumb by a spring, at once with reduced motion, and mirrored in RTL", () => {
  const springs = vi.spyOn(Animated, "spring");
  let root = render(<Switch label="알림" checked={false} />);
  expect(springs).not.toHaveBeenCalled();
  root = render(<Switch label="알림" checked />);
  expect(springs).toHaveBeenCalledOnce();
  const travel = () => root.findAllByType(Animated.View).map(node => (StyleSheet.flatten(node.props.style) as { transform?: [{ translateX?: { configuration: { outputRange: number[] } } }] }).transform?.[0].translateX?.configuration.outputRange).find(Boolean);
  expect(travel()).toEqual([0, 20]);
  render(<Switch label="알림" checked />, { reducedMotion: true });
  springs.mockClear();
  render(<Switch label="알림" checked={false} />, { reducedMotion: true });
  expect(springs).not.toHaveBeenCalled();
  act(() => tree!.update(<HjmNativeProvider theme="light" direction="rtl"><Switch label="알림" checked /></HjmNativeProvider>));
  root = tree!.root;
  expect(travel()).toEqual([0, -20]);
});

it("marks the control inside a Field that has an error", () => {
  const field = (error?: string) => <Field label="이름" {...(error ? { error } : {})}>{() => <TextField accessibilityLabel="이름" />}</Field>;
  expect(ringColor(render(field()))).toBeUndefined();
  expect(ringColor(render(field("이름을 확인해 주세요")))).toBe(THEMES.light.danger);
});

it("fades the state ring away before removing it", () => {
  const field = (error?: string) => <TextField label="이름" {...(error ? { error } : {})} />;
  const timing = vi.spyOn(Animated, "timing");
  render(field("확인해 주세요"));
  // An error present from the start is simply there.
  expect(timing).not.toHaveBeenCalled();
  let finish!: (result: { finished: boolean }) => void;
  timing.mockReturnValue({ start: (done?: typeof finish) => { finish = done!; }, stop: () => undefined } as never);
  const root = render(field());
  expect(ringColor(root)).toBe(THEMES.light.danger);
  act(() => finish({ finished: true }));
  expect(ringColor(root)).toBeUndefined();
});

it("carries the query editor into the Combobox sheet and filters there", () => {
  const focus = vi.fn();
  const root = render(<Combobox label="도시" items={[{ id: "s", label: "서울", textValue: "서울" }, { id: "b", label: "부산", textValue: "부산" }]}
    clearLabel="지우기" dismissLabel="닫기" emptyMessage="없음" loadingMessage="찾는 중" />,
  { nodeMock: element => (element.props as { accessibilityRole?: string }).accessibilityRole === "search" ? { focus, blur: () => undefined } : {} });
  const editors = () => root.findAllByType(TextInput);
  const options = () => root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio").map(node => node.props.accessibilityLabel);
  expect(editors()).toHaveLength(1);
  act(() => editors()[0]!.props.onFocus({}));
  expect(editors()).toHaveLength(2);
  const sheetEditor = editors().find(node => node.props.accessibilityRole === "search")!;
  act(() => sheetEditor.props.onChangeText("부"));
  expect(options()).toEqual(["부산"]);
  expect(editors().map(node => node.props.value)).toEqual(["부", "부"]);
});

it("leaves the line height of a one-line editor to iOS and keeps it on Android", () => {
  const os = Platform.OS;
  try {
    for (const [name, expected] of [["ios", false], ["android", true]] as const) {
      (Platform as { OS: string }).OS = name;
      const style = StyleSheet.flatten(render(<TextField key={name} label="이름" />).findByType(TextInput).props.style) as { lineHeight?: number };
      expect(style.lineHeight !== undefined).toBe(expected);
    }
  } finally { (Platform as { OS: string }).OS = os; }
});

it("keeps one name and an unbroken state from pending to the completion mark", () => {
  const button = (loading: boolean, confirmed: boolean) => <Button loading={loading} loadingLabel="저장 중" completion={{ confirmed, label: "저장됨" }}>저장</Button>;
  const host = () => tree!.root.findByType(Pressable);
  const spoken = () => [host().props.accessibilityLabel, host().props.accessibilityState.busy, host().props.accessibilityState.disabled];
  render(button(false, false));
  const pressable = host();
  expect(spoken()).toEqual(["저장", false, false]);
  render(button(true, false));
  expect(spoken()).toEqual(["저장 중", true, true]);
  // Hold every fade open: the name and state must not wait for the outgoing spinner.
  const pending: ((result: { finished: boolean }) => void)[] = [];
  vi.spyOn(Animated, "timing").mockImplementation((() => ({ start: (done?: (result: { finished: boolean }) => void) => { if (done) pending.push(done); }, stop: () => undefined })) as never);
  const layers = () => host().findAllByType(Animated.View).filter(node => typeof (StyleSheet.flatten(node.props.style) as { opacity?: { current?: number } }).opacity?.current === "number");
  render(button(false, true));
  expect(spoken()).toEqual(["저장됨", false, false]);
  // Same host throughout, so a screen reader's focus stays on it.
  expect(host()).toBe(pressable);
  const during = layers().length;
  act(() => { for (const done of pending) done({ finished: true }); });
  expect(spoken()).toEqual(["저장됨", false, false]);
  // The spinner layer is dropped once its fade is over.
  expect(layers()).toHaveLength(during - 1);
});
