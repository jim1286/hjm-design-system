import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View } from "react-native";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DatePicker } from "../src/date-picker.js";
import { Combobox, Select } from "../src/forms.js";
import { PasswordField, SearchField } from "../src/inputs.js";
import { NumberField } from "../src/number-field.js";
import { TimePicker } from "../src/time-picker.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });

type Box = Record<string, number | string | undefined>;
const styleOf = (node: ReactTestInstance): Box => StyleSheet.flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style) as Box;
const glyphSize = 20;
/** Width of an action's box and where a 20 glyph in it ends, from that box's end. */
const glyphInset = (box: Box) => {
  if (box.alignItems !== "center") return Number(box.paddingEnd ?? box.paddingStart);
  return (Number(box.width ?? box.minWidth) - glyphSize) / 2;
};
/** The nearest ancestor that draws the field's outline. */
const frameOf = (node: ReactTestInstance): Box => {
  for (let at = node.parent; at; at = at.parent) {
    const box = at.props.style === undefined ? {} : styleOf(at);
    if (box.borderWidth === 1 && box.borderColor !== undefined && Number(box.minHeight) >= 48) return box;
  }
  throw new Error("no field frame");
};
const items = [{ id: "a", label: "서울", textValue: "서울" }];
const words = { clearLabel: "지우기", dismissLabel: "닫기", emptyMessage: "없음", loadingMessage: "찾는 중" };
const cases: readonly (readonly [string, ReactElement, string, number])[] = [
  ["SearchField clear", <SearchField accessibilityLabel="검색" clearLabel="지우기" busyLabel="찾는 중" defaultValue="가" />, "지우기", 16],
  ["SearchField large", <SearchField size="large" accessibilityLabel="검색" clearLabel="지우기" busyLabel="찾는 중" defaultValue="가" />, "지우기", 16],
  ["SearchField busy", <SearchField busy accessibilityLabel="검색" clearLabel="지우기" busyLabel="찾는 중" />, "찾는 중", 16],
  ["PasswordField", <PasswordField autofillHint="current" label="비밀번호" revealLabel="보기" concealLabel="숨기기" />, "보기", 16],
  ["PasswordField large", <PasswordField size="large" autofillHint="current" label="비밀번호" revealLabel="보기" concealLabel="숨기기" />, "보기", 16],
  ["Combobox clear", <Combobox label="도시" items={items} defaultSelectedKey="a" {...words} />, "지우기", 16],
  ["NumberField minus", <NumberField label="수" min={0} max={9} defaultValue={1} incrementLabel="더하기" decrementLabel="빼기" />, "빼기", 16],
  ["NumberField plus", <NumberField label="수" min={0} max={9} defaultValue={1} incrementLabel="더하기" decrementLabel="빼기" />, "더하기", 16],
];

// `inset` is where the text of that field starts today: the native large PasswordField draws 16 (its recipe says 20).
describe.each(["ltr", "rtl"] as const)("field end glyphs, %s", (direction) => {
  const render = (node: ReactElement) => { act(() => { tree = create(<HjmNativeProvider theme="light" direction={direction}>{node}</HjmNativeProvider>); }); return tree!.root; };

  it.each(cases)("%s ends on the text inset and keeps a 44 target", (_name, node, label, inset) => {
    const root = render(node);
    const action = root.findAll((found) => found.props.accessibilityLabel === label && (found.type === Pressable || found.props.accessibilityRole === "progressbar"))[0]!;
    const box = styleOf(action);
    // Only logical sides, so the same numbers hold on the other side in RTL.
    expect(box.marginRight ?? box.marginLeft ?? box.paddingRight ?? box.paddingLeft).toBeUndefined();
    expect(Number(frameOf(action).paddingHorizontal) + Number(box.marginEnd ?? 0) + glyphInset(box)).toBe(inset);
    const slop = typeof action.props.hitSlop === "number" ? action.props.hitSlop : 0;
    if (action.type === Pressable) expect(Number(box.width ?? box.minWidth) + 2 * slop).toBeGreaterThanOrEqual(44);
  });

  it.each([["medium", 16], ["large", 20]] as const)("DatePicker %s clear ends on the text inset", (size, inset) => {
    const root = render(<DatePicker size={size} clearLabel="지우기" closeLabel="닫기" monthLabel="10월" composeAccessibleName={({ date }) => date}
      descriptor={{ grid: { cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-10-0${index + 1}` })), weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const, todayDate: "2026-10-01" },
        label: "날짜", displayValue: "10월 1일", placeholder: "고르기", open: false, onOpenChange: () => {}, selectedDate: "2026-10-01", onSelectionChange: () => {} }} />);
    const clear = root.findAll((node) => node.type === Pressable && node.props.accessibilityLabel === "지우기")[0]!;
    let holder: ReactTestInstance = clear;
    while (styleOf(holder).position !== "absolute") holder = holder.parent!.props.style === undefined ? holder.parent!.parent! : holder.parent!;
    // `end` counts from outside the frame's 1 border, the inset from inside it.
    expect(Number(styleOf(holder).end) - 1 + (44 - glyphSize) / 2).toBe(inset);
  });

  it("closed fields that open a sheet carry a glyph", () => {
    const labels = { label: "시각", hour: "시", minute: "분", placeholder: "고르기", confirm: "확인", cancel: "닫기" };
    const glyphs = (root: ReactTestInstance) => root.findAll((node) => node.props.size === glyphSize && node.props.color !== undefined);
    expect(glyphs(render(<TimePicker value={null} labels={labels} onValueChange={() => {}} />)).length).toBeGreaterThan(0);
    act(() => tree!.unmount());
    expect(glyphs(render(<Select label="도시" placeholder="고르기" dismissLabel="닫기" items={items} />)).length).toBeGreaterThan(0);
    act(() => tree!.unmount());
    const root = render(<Combobox label="도시" items={items} {...words} />);
    const arrow = root.findAllByType(Pressable).find((node) => node.props.accessible === false && styleOf(node).marginEnd === -12)!;
    act(() => arrow.props.onPress());
    expect(root.findAll((node) => node.type === View || typeof node.type === "string").some((node) => node.props.accessibilityRole === "radiogroup")).toBe(true);
  });

  it("outlines the chosen time in the list without a fill or a shift", () => {
    const labels = { label: "시각", hour: "시", minute: "분", placeholder: "고르기", confirm: "확인", cancel: "닫기" };
    const root = render(<TimePicker presentation="inline" value="14:30" labels={labels} onValueChange={() => {}} />);
    const row = (label: string) => root.findAllByType(Pressable).find((node) => node.props.accessibilityLabel === label)!;
    const chosen = styleOf(row("14 시")), other = styleOf(row("13 시"));
    expect(row("14 시").props.accessibilityState.checked).toBe(true);
    expect(chosen.backgroundColor).toBeUndefined();
    expect(chosen.borderColor).not.toBe("transparent");
    expect({ ...chosen, borderColor: "transparent" }).toEqual(other);
  });
});
