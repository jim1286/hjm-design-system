import { useState } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, TextInput, View } from "react-native";
import { describe, expect, it, vi } from "vitest";

import * as inputs from "../src/inputs-public.js";
import * as root from "../src/index.js";
import { NumberField } from "../src/number-field.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
  .IS_REACT_ACT_ENVIRONMENT = true;

function render(node: React.ReactNode, direction: "ltr" | "rtl" = "ltr"): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <HjmNativeProvider direction={direction} reducedMotion textScale={1.6} theme="light">
        {node}
      </HjmNativeProvider>,
    );
  });
  return renderer!;
}

function byLabel(renderer: ReactTestRenderer, label: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === label);
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (typeof style === "function") return flattenStyle(style({ pressed: false }));
  if (!Array.isArray(style)) return (style ?? {}) as Record<string, unknown>;
  return Object.assign({}, ...style.map(flattenStyle));
}

describe("Native NumberField", () => {
  it("moves by stepperStep from a typed value without snapping it to that amount (2026-12-18)", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField decrementLabel="금액 줄이기" incrementLabel="금액 늘리기" label="금액" max={1_000_000} min={0}
        stepperStep={1000} defaultValue={38_500} onValueChange={onValueChange} />,
    );
    act(() => byLabel(renderer, "금액 늘리기").props.onPress());
    expect(onValueChange).toHaveBeenLastCalledWith(39_500);
    act(() => renderer.root.findByType(TextInput).props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
    expect(onValueChange).toHaveBeenLastCalledWith(38_500);
  });

  it("is public from the root, inputs family, and dedicated implementation", () => {
    expect(root.NumberField).toBe(NumberField);
    expect(inputs.NumberField).toBe(NumberField);
  });

  // 2026-12-18 Utilverse QA round 17: a tap before a centred "20" made "201", and a digit beside 0 showed "052".
  it("selects the value on focus and drops leading zeros as they are typed", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField decrementLabel="분 줄이기" incrementLabel="분 늘리기" label="분" max={59} min={0} defaultValue={0} onValueChange={onValueChange} />,
    );
    const input = renderer.root.findByType(TextInput);
    expect(input.props.selectTextOnFocus).toBe(true);
    act(() => input.props.onChangeText("05"));
    expect(renderer.root.findByType(TextInput).props.value).toBe("5");
    expect(onValueChange).toHaveBeenLastCalledWith(5);
    act(() => renderer.root.findByType(TextInput).props.onChangeText("52"));
    expect(renderer.root.findByType(TextInput).props.value).toBe("52");
  });

  it("steps from empty, disables at boundaries, and exposes named 44pt actions", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField
        decrementLabel="인원 줄이기"
        incrementLabel="인원 늘리기"
        label="인원"
        max={3}
        min={1}
        onValueChange={onValueChange}
      />,
    );
    const decrement = byLabel(renderer, "인원 줄이기");
    const increment = byLabel(renderer, "인원 늘리기");
    expect(decrement.type).toBe(Pressable);
    expect(increment.type).toBe(Pressable);
    // Fills the 48 frame inside its border with no divider; the slop reaches the frame's own edge.
    expect(flattenStyle(decrement.props.style({ pressed: false }))).toMatchObject({ alignSelf: "stretch", minHeight: 44, minWidth: 44 });
    expect(decrement.props.hitSlop).toEqual({ top: 1, bottom: 1 });

    act(() => increment.props.onPress());
    expect(renderer.root.findByType(TextInput).props.value).toBe("1");
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    expect(byLabel(renderer, "인원 줄이기").props.accessibilityState.disabled).toBe(true);

    act(() => byLabel(renderer, "인원 늘리기").props.onPress());
    act(() => byLabel(renderer, "인원 늘리기").props.onPress());
    expect(renderer.root.findByType(TextInput).props.value).toBe("3");
    expect(byLabel(renderer, "인원 늘리기").props.accessibilityState.disabled).toBe(true);
    const callsAtMax = onValueChange.mock.calls.length;
    act(() => renderer.root.findByType(TextInput).props.onAccessibilityAction({
      nativeEvent: { actionName: "increment" },
    }));
    expect(onValueChange).toHaveBeenCalledTimes(callsAtMax);
  });

  it("keeps drafts local and shares blur snapping with Web", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField
        decrementLabel="감소"
        incrementLabel="증가"
        label="타율"
        max={1}
        min={0}
        step={0.001}
        defaultValue={0.3}
        onValueChange={onValueChange}
      />,
    );
    let input = renderer.root.findByType(TextInput);
    act(() => input.props.onChangeText("-"));
    expect(renderer.root.findByType(TextInput).props.value).toBe("-");
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => renderer.root.findByType(TextInput).props.onBlur({}));
    expect(renderer.root.findByType(TextInput).props.value).toBe("0.3");

    input = renderer.root.findByType(TextInput);
    act(() => input.props.onChangeText("0.3574"));
    // The digits stay as typed; the value already is the one blur settles on.
    expect(renderer.root.findByType(TextInput).props.value).toBe("0.3574");
    expect(onValueChange).toHaveBeenLastCalledWith(0.357);
    act(() => renderer.root.findByType(TextInput).props.onBlur({}));
    expect(renderer.root.findByType(TextInput).props.value).toBe("0.357");
    expect(onValueChange).toHaveBeenLastCalledWith(0.357);
  });

  it("reports a typed value that is already valid without waiting for blur, and keeps the typed text", () => {
    // A form's taps keep the keyboard (keyboardShouldPersistTaps), so pressing 기록하기 does not blur the field: the
    // button must see 12000 while the field still has focus (2026-12-08 Utilverse).
    const onValueChange = vi.fn();
    function Controlled() {
      const [amount, setAmount] = useState<number | null>(null);
      return <NumberField decrementLabel="감소" incrementLabel="증가" label="금액" max={100000000} min={0} step={0.5} value={amount}
        onValueChange={(next) => { onValueChange(next); setAmount(next); }} />;
    }
    const renderer = render(<Controlled />);
    const type = (text: string) => act(() => renderer.root.findByType(TextInput).props.onChangeText(text));
    type("12000");
    expect(onValueChange).toHaveBeenLastCalledWith(12000);
    expect(renderer.root.findByType(TextInput).props.value).toBe("12000");
    // The controlled echo does not rewrite text that is still being typed.
    type("12.");
    expect(onValueChange).toHaveBeenLastCalledWith(12);
    expect(renderer.root.findByType(TextInput).props.value).toBe("12.");
    // Off-grid text reports the value blur would snap it to, at once, and keeps the typed text until blur: a save
    // pressed with the keyboard up stored the last on-grid 62.4 for 62.47 (2026-12-19 Utilverse QA round 29 B).
    type("12.3");
    expect(onValueChange).toHaveBeenLastCalledWith(12.5);
    expect(renderer.root.findByType(TextInput).props.value).toBe("12.3");
    const calls = onValueChange.mock.calls.length;
    act(() => renderer.root.findByType(TextInput).props.onBlur({}));
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    expect(renderer.root.findByType(TextInput).props.value).toBe("12.5");
    // Emptying the field reports null at once.
    type("");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("settles text past max on max at once, before any blur", () => {
    // A sheet's save pressed with the keyboard up stored 0 for 999999999990 (2026-12-09 Utilverse QA; clamp at once).
    const onValueChange = vi.fn();
    function Controlled() {
      const [cups, setCups] = useState<number | null>(0);
      return <NumberField decrementLabel="감소" incrementLabel="증가" label="잔" max={30} min={0} value={cups}
        onValueChange={(next) => { onValueChange(next); setCups(next); }} />;
    }
    const renderer = render(<Controlled />);
    act(() => renderer.root.findByType(TextInput).props.onChangeText("999999999990"));
    expect(onValueChange).toHaveBeenLastCalledWith(30);
    expect(renderer.root.findByType(TextInput).props.value).toBe("30");
  });

  it("hands a save pressed with the keyboard up the grid value of off-grid digits (2026-12-19 QA round 29 B)", () => {
    let saved: number | null = 62.4;
    function Weight() {
      const [kg, setKg] = useState<number | null>(62.4);
      return <NumberField decrementLabel="감소" incrementLabel="증가" label="몸무게" max={300} min={0} step={0.1} value={kg}
        onValueChange={(next) => { saved = next; setKg(next); }} />;
    }
    const renderer = render(<Weight />);
    act(() => renderer.root.findByType(TextInput).props.onChangeText("62.47"));
    expect(saved).toBe(62.5);
    expect(renderer.root.findByType(TextInput).props.value).toBe("62.47");
  });

  it("tells its owner while the shown text is not the value it holds, without settling it (2026-12-20 QA round 35 B)", () => {
    // min 1 showing "0" with the keyboard up: the save read the earlier 1 and stored it under the shown 0.
    const validity: boolean[] = [];
    let saved: number | null = 1;
    function Quantity() {
      const [count, setCount] = useState<number | null>(1);
      return <NumberField decrementLabel="감소" incrementLabel="증가" label="수량" max={99} min={1} value={count}
        onValueChange={(next) => { saved = next; setCount(next); }} onDraftValidityChange={(valid) => validity.push(valid)} />;
    }
    const renderer = render(<Quantity />);
    const type = (text: string) => act(() => renderer.root.findByType(TextInput).props.onChangeText(text));
    type("0");
    expect(renderer.root.findByType(TextInput).props.value).toBe("0");
    expect(saved).toBe(1);
    expect(validity).toEqual([false]);
    // Typing on toward the range neither settles the text nor reports twice; reaching it reports the value and validity.
    type("5");
    expect(saved).toBe(5);
    expect(validity).toEqual([false, true]);
    // Blur corrects text it could not report, and the field is valid again.
    type("0");
    act(() => renderer.root.findByType(TextInput).props.onBlur({}));
    expect(renderer.root.findByType(TextInput).props.value).toBe("1");
    expect(saved).toBe(1);
    expect(validity).toEqual([false, true, false, true]);
  });

  it("keeps min-10 text typed digit by digit as typed and reports the value only once it is in range", () => {
    const onValueChange = vi.fn();
    const onDraftValidityChange = vi.fn();
    const renderer = render(
      <NumberField decrementLabel="감소" incrementLabel="증가" label="인원" max={50} min={10} defaultValue={10}
        onValueChange={onValueChange} onDraftValidityChange={onDraftValidityChange} />,
    );
    act(() => renderer.root.findByType(TextInput).props.onChangeText("1"));
    expect(renderer.root.findByType(TextInput).props.value).toBe("1");
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => renderer.root.findByType(TextInput).props.onChangeText("15"));
    expect(onValueChange).toHaveBeenLastCalledWith(15);
    expect(onDraftValidityChange.mock.calls).toEqual([[false], [true]]);
  });

  it("shows the value its owner kept when the owner clamps a typed value back to the one it already had", () => {
    // DurationField at its 3시간 cap: 59 typed into 초 is reported, the total clamps back to 3:00:00, so 초 stays 0 and
    // the controlled value never changes (2026-12-10 Utilverse QA showed "59" until blur).
    function Capped() {
      const [seconds, setSeconds] = useState<number | null>(0);
      return <NumberField decrementLabel="감소" incrementLabel="증가" label="초" max={59} min={0} value={seconds}
        onValueChange={() => setSeconds(0)} />;
    }
    const renderer = render(<Capped />);
    act(() => renderer.root.findByType(TextInput).props.onChangeText("59"));
    expect(renderer.root.findByType(TextInput).props.value).toBe("0");
  });

  it("announces a valid draft and steps to the next directional boundary", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField
        decrementLabel="감소"
        defaultValue={2}
        getValueText={(value) => `${value}점`}
        incrementLabel="증가"
        label="값"
        max={10}
        min={0}
        onValueChange={onValueChange}
        step={0.5}
      />,
    );

    act(() => renderer.root.findByType(TextInput).props.onChangeText("4.26"));
    expect(renderer.root.findByType(TextInput).props.accessibilityValue).toEqual({
      min: 0,
      max: 10,
      now: 4.26,
      text: "4.26점",
    });
    act(() => byLabel(renderer, "증가").props.onPress());
    expect(renderer.root.findByType(TextInput).props.value).toBe("4.5");
    expect(onValueChange).toHaveBeenLastCalledWith(4.5);

    act(() => renderer.root.findByType(TextInput).props.onChangeText("4.24"));
    act(() => byLabel(renderer, "감소").props.onPress());
    expect(renderer.root.findByType(TextInput).props.value).toBe("4");
    expect(onValueChange).toHaveBeenLastCalledWith(4);
  });

  it("updates stepper availability from the visible draft", () => {
    const renderer = render(
      <NumberField
        decrementLabel="감소"
        defaultValue={10}
        incrementLabel="증가"
        label="값"
        max={10}
        min={0}
      />,
    );
    expect(byLabel(renderer, "증가").props.accessibilityState.disabled).toBe(true);

    act(() => renderer.root.findByType(TextInput).props.onChangeText("4"));
    expect(byLabel(renderer, "증가").props.accessibilityState.disabled).toBe(false);
    act(() => byLabel(renderer, "증가").props.onPress());
    expect(renderer.root.findByType(TextInput).props.value).toBe("5");

    act(() => renderer.root.findByType(TextInput).props.onChangeText("0"));
    expect(byLabel(renderer, "감소").props.accessibilityState.disabled).toBe(true);
    act(() => renderer.root.findByType(TextInput).props.onChangeText("6"));
    expect(byLabel(renderer, "감소").props.accessibilityState.disabled).toBe(false);
  });

  it("uses accessibility actions and applies the explicit Provider scale once", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField
        decrementLabel="감소"
        getValueText={(value) => `${value}명`}
        incrementLabel="증가"
        label="인원"
        max={8}
        min={1}
        defaultValue={2}
        onValueChange={onValueChange}
      />,
      "rtl",
    );
    const input = renderer.root.findByType(TextInput);
    expect(input.props.accessibilityActions).toEqual([
      { name: "increment", label: "증가" },
      { name: "decrement", label: "감소" },
    ]);
    expect(input.props.accessibilityValue).toEqual({ min: 1, max: 8, now: 2, text: "2명" });
    expect(flattenStyle(input.props.style)).toMatchObject({
      fontSize: 14 * 1.6,
      lineHeight: 20 * 1.6,
      fontVariant: ["tabular-nums"],
    });
    expect(input.props.allowFontScaling).toBe(false);
    expect(input.props.maxFontSizeMultiplier).toBeUndefined();
    const logicalFrame = renderer.root.findAllByType(View).find(
      (view) => {
        const style = flattenStyle(view.props.style);
        return style.direction === "rtl" && style.flexDirection === "row";
      },
    );
    expect(logicalFrame).toBeDefined();

    act(() => input.props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    expect(renderer.root.findByType(TextInput).props.value).toBe("3");
  });

  it("keeps a rejected controlled action on the supplied value", () => {
    const onValueChange = vi.fn();
    const renderer = render(
      <NumberField
        decrementLabel="감소"
        incrementLabel="증가"
        label="수량"
        max={10}
        min={0}
        value={4}
        onValueChange={onValueChange}
      />,
    );
    act(() => byLabel(renderer, "증가").props.onPress());
    expect(onValueChange).toHaveBeenCalledWith(5);
    expect(renderer.root.findByType(TextInput).props.value).toBe("4");
  });
  it("groups thousands while typing, reports the same numbers and sets the caret once", () => {
    // 2026-12-13 Utilverse 더치페이 QA: "100000" in 총 금액 could not be read at a glance.
    const onValueChange = vi.fn();
    function Amount() {
      const [amount, setAmount] = useState<number | null>(null);
      return <NumberField decrementLabel="감소" incrementLabel="증가" label="총 금액" max={100000000} min={0} value={amount} grouping="thousands"
        stepperVisibility="hidden" onValueChange={(next) => { onValueChange(next); setAmount(next); }} />;
    }
    const renderer = render(<Amount />);
    const input = () => renderer.root.findByType(TextInput);
    const type = (text: string) => act(() => input().props.onChangeText(text));
    type("1000");
    expect(input().props.value).toBe("1,000");
    expect(onValueChange).toHaveBeenLastCalledWith(1000);
    // Android keeps the caret index when the value is rewritten; HJM sets it after the digit just typed (the end).
    expect(input().props.selection).toEqual({ start: 5, end: 5 });
    // The next native selection event releases it, so the person can move the caret.
    act(() => input().props.onSelectionChange({ nativeEvent: { selection: { start: 5, end: 5 } } }));
    expect(input().props.selection).toBeUndefined();
    type("1,0000");
    expect(input().props.value).toBe("10,000");
    expect(onValueChange).toHaveBeenLastCalledWith(10000);
    type("10,00000");
    expect(input().props.value).toBe("1,000,000");
    expect(onValueChange).toHaveBeenLastCalledWith(1000000);
    // Pasting a grouped amount reads the digits.
    type("38,500");
    expect(onValueChange).toHaveBeenLastCalledWith(38500);
    expect(input().props.value).toBe("38,500");
    // Backspace right after a comma removes the digit before it.
    type("38500");
    expect(input().props.value).toBe("3,500");
    expect(onValueChange).toHaveBeenLastCalledWith(3500);
    // The same digits pasted over the whole text are kept: the change event's caret is at their end.
    const change = (text: string, caret: number) => act(() => {
      input().props.onChange({ nativeEvent: { text, selection: { start: caret, end: caret } } });
      input().props.onChangeText(text);
    });
    change("3500", 4);
    expect(input().props.value).toBe("3,500");
    expect(onValueChange).toHaveBeenLastCalledWith(3500);
    // The spoken value is the grouped text; the controlled echo keeps the commas.
    expect(input().props.accessibilityValue).toMatchObject({ now: 3500, text: "3,500" });
    act(() => input().props.onBlur({}));
    expect(input().props.value).toBe("3,500");
    type("");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(input().props.value).toBe("");
  });

  it("groups decimals and negatives without touching the fraction, and clamps grouped text past max", () => {
    const onValueChange = vi.fn();
    const renderer = render(<NumberField decrementLabel="감소" incrementLabel="증가" label="잔액" max={1000000} min={-1000000} step={0.01}
      grouping="thousands" onValueChange={onValueChange} />);
    const input = () => renderer.root.findByType(TextInput);
    act(() => input().props.onChangeText("-12345.678"));
    expect(input().props.value).toBe("-12,345.678");
    act(() => input().props.onBlur({}));
    expect(onValueChange).toHaveBeenLastCalledWith(-12345.68);
    expect(input().props.value).toBe("-12,345.68");
    act(() => input().props.onChangeText("99999999"));
    expect(onValueChange).toHaveBeenLastCalledWith(1000000);
    expect(input().props.value).toBe("1,000,000");
    expect(input().props.selection).toEqual({ start: 9, end: 9 });
  });

  it("keeps the previous field when grouping and stepper visibility are omitted", () => {
    const renderer = render(<NumberField decrementLabel="감소" incrementLabel="증가" label="금액" max={1000000} min={0} defaultValue={100000} />);
    const input = renderer.root.findByType(TextInput);
    expect(input.props.value).toBe("100000");
    expect(input.props.selection).toBeUndefined();
    expect(renderer.root.findAllByType(Pressable)).toHaveLength(2);
    expect(flattenStyle(input.props.style)).toMatchObject({ textAlign: "center", paddingHorizontal: 4 });
  });

  it("hides the steppers on request and keeps stepping through accessibility actions", () => {
    const onValueChange = vi.fn();
    const renderer = render(<NumberField decrementLabel="감소" incrementLabel="증가" label="금액" max={1000000} min={0} defaultValue={5}
      stepperVisibility="hidden" onValueChange={onValueChange} />);
    expect(renderer.root.findAllByType(Pressable)).toHaveLength(0);
    const input = renderer.root.findByType(TextInput);
    expect(flattenStyle(input.props.style)).toMatchObject({ textAlign: "left", paddingHorizontal: 16 });
    act(() => input.props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
    expect(onValueChange).toHaveBeenLastCalledWith(6);
  });
});
