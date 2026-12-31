import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet, TextInput } from "react-native";
import { afterEach, expect, it } from "vitest";
import type { ReactElement } from "react";
import { Combobox, Select } from "../src/forms.js";
import { OtpField, SearchField, SegmentedControl, TextField } from "../src/inputs.js";
import { NumberField } from "../src/number-field.js";
import { HjmNativeProvider } from "../src/provider.js";
import { TagsInput } from "../src/tags-input.js";
import { TimePicker } from "../src/time-picker.js";

const canvas = "#fff4f3", surface = "#fffffe";
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const render = (node: ReactElement) => {
  act(() => { tree = create(<HjmNativeProvider theme="light" textScale={1} brandPalette={{ light: { bg: canvas, surface } }}>{node}</HjmNativeProvider>); });
  return tree!.root;
};
const flat = (node: ReactTestInstance) => StyleSheet.flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style) ?? {};
const frames = (root: ReactTestInstance) => root.findAll(node => typeof node.type === "string" && flat(node).backgroundColor === surface);
const steppers = { incrementLabel: "더하기", decrementLabel: "빼기" };
const time = { label: "시각", hour: "시", minute: "분", placeholder: "선택", confirm: "확인", cancel: "취소" };

// fieldFrameContract.background: every field shares one interior whatever the page behind it is (2026-12-09).
it.each([
  ["Select", <Select key="s" label="구" placeholder="선택" items={[{ id: "a", label: "가", textValue: "가" }]} dismissLabel="닫기" />],
  ["Combobox", <Combobox key="c" label="구" items={[{ id: "a", label: "가", textValue: "가" }]} clearLabel="지우기" dismissLabel="닫기" emptyMessage="없음" loadingMessage="찾는 중" />],
  ["NumberField", <NumberField key="n" label="수" min={0} max={9} {...steppers} />],
  ["TimePicker", <TimePicker key="t" value={null} onValueChange={() => undefined} labels={time} />],
  ["TagsInput", <TagsInput key="g" label="태그" composeRemoveLabel={tag => tag} />],
  ["OtpField", <OtpField key="o" label="코드" length={4} />],
] as [string, ReactElement][])("%s fills its interior with surface on a tinted page", (_name, node) => {
  const root = render(node);
  expect(frames(root).length).toBeGreaterThan(0);
  expect(root.findAll(item => typeof item.type === "string" && flat(item).backgroundColor === canvas)).toHaveLength(0);
});

// 44, level with the medium Button beside it (bd7de18b). The border counts inside minHeight; an editor of the full minHeight stood 2 taller than the Button beside it.
it.each([
  ["TextField", <TextField key="t" label="이름" />],
  ["SearchField", <SearchField key="s" label="찾기" clearLabel="지우기" busyLabel="찾는 중" />],
  ["NumberField", <NumberField key="n" label="수" min={0} max={9} {...steppers} />],
  ["Combobox", <Combobox key="c" label="구" items={[{ id: "a", label: "가", textValue: "가" }]} clearLabel="지우기" dismissLabel="닫기" emptyMessage="없음" loadingMessage="찾는 중" />],
] as [string, ReactElement][])("%s keeps a 44 frame around its editor", (_name, node) => {
  const root = render(node);
  const editor = flat(root.findByType(TextInput));
  expect(flat(frames(root)[0]!).minHeight).toBe(44);
  expect(editor.minHeight).toBe(42);
  const padding = Number(editor.paddingVertical ?? 0) * 2;
  expect(Number(editor.lineHeight) + padding).toBeLessThanOrEqual(42);
});

it("marks the active OTP slot and a focused TagsInput with the field focus ring", () => {
  const rings = (root: ReactTestInstance) => root.findAllByProps({ testID: "hjm-field-state-ring" }).filter(node => typeof node.type === "string");
  const otp = render(<OtpField label="코드" length={4} />);
  expect(rings(otp)).toHaveLength(0);
  act(() => otp.findByType(TextInput).props.onFocus({}));
  expect(rings(otp)).toHaveLength(1);
  act(() => tree!.unmount());
  const tags = render(<TagsInput label="태그" composeRemoveLabel={tag => tag} />);
  act(() => tags.findByType(TextInput).props.onFocus({}));
  expect(rings(tags)).toHaveLength(1);
});

it("leaves an underline OTP slot unfilled, so no box shows on a sheet or card", () => {
  const root = render(<OtpField label="코드" length={4} presentation="underline" />);
  expect(root.findAll(node => typeof node.type === "string" && [canvas, surface].includes(String(flat(node).backgroundColor)))).toHaveLength(0);
});

it("keeps a connected option the same width whether or not it is chosen", () => {
  const root = render(<SegmentedControl label="보기" items={[{ value: "a", label: "가" }, { value: "b", label: "나" }]} />);
  const inset = root.findAll(node => typeof node.type === "string" && node.props.accessibilityRole === "radio")
    .map(flat).map(style => Number(style.borderWidth) + Number(style.paddingHorizontal));
  expect(new Set(inset).size).toBe(1);
});
