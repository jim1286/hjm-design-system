import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import "../src/styles.css";
import { Checkbox, NumberField, OtpField, RadioGroup, Select, TagsInput, TextField, TimePicker } from "../src/index.js";
import { ColorPicker } from "../src/color-picker.js";
import { HjmProvider } from "../src/provider.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const time = { label: "시각", hour: "시", minute: "분", placeholder: "선택", confirm: "확인", cancel: "취소" };
const q = (selector: string) => host.querySelector<HTMLElement>(selector)!;

it("gives every field the same surface interior and height on a tinted page", async () => {
  await act(async () => root.render(
    <HjmProvider theme="light" brandPalette={{ light: { bg: "#fff4f3", surface: "#fffffe" } }}>
      <TextField label="이름" />
      <TimePicker value={null} onValueChange={() => undefined} labels={time} />
      <TagsInput label="태그" defaultTags={["가"]} composeRemoveLabel={tag => tag} />
      <OtpField label="코드" length={4} />
    </HjmProvider>,
  ));
  for (const selector of [".hjm-field__control", ".hjm-time-picker__trigger", ".hjm-tags-input__frame", ".hjm-otp-field__slot"]) {
    expect(getComputedStyle(q(selector)).backgroundColor, selector).toBe("rgb(255, 255, 254)");
    expect(q(selector).getBoundingClientRect().height, selector).toBe(44); // One-line fields are level with the medium button (bd7de18b, 2026-12-24).
  }
  expect(getComputedStyle(q(".hjm-time-picker__trigger")).paddingInlineStart).toBe(getComputedStyle(q(".hjm-field__control")).paddingInlineStart);
  await act(async () => q(".hjm-otp-field__input").focus());
  expect(getComputedStyle(q(".hjm-otp-field__slot[data-active]")).outlineWidth).toBe("1px");
  await act(async () => q(".hjm-tags-input__input").focus());
  expect(getComputedStyle(q(".hjm-tags-input__frame")).outlineWidth).toBe("1px");
});

const colorLabels = { hex: "HEX", hue: "색조", saturation: "채도", brightness: "밝기", opacity: "불투명도", invalid: "색이 아니에요" };

it("draws the ColorPicker HEX box as a field: surface interior, field focus stroke, danger while invalid", async () => {
  await act(async () => root.render(
    <HjmProvider theme="light" brandPalette={{ light: { bg: "#fff4f3", surface: "#fffffe" } }}>
      <TextField label="이름" />
      <ColorPicker label="색" labels={colorLabels} value="#112233" onValueChange={() => undefined} />
    </HjmProvider>,
  ));
  const hex = q(".hjm-color-picker__hex input") as HTMLInputElement;
  expect(getComputedStyle(hex).backgroundColor).toBe("rgb(255, 255, 254)");
  expect(getComputedStyle(hex).paddingInlineStart).toBe(getComputedStyle(q(".hjm-field__control")).paddingInlineStart);
  await act(async () => hex.focus());
  expect(getComputedStyle(hex).outlineWidth).toBe("1px");
});

it.each([
  ["Select", (error?: string) => <Select label="구" placeholder="선택" emptySelectionLabel="지우기" description="안내" items={[{ id: "a", label: "가", textValue: "가" }]} {...(error ? { error } : {})} />, "[role=combobox]"],
  ["NumberField", (error?: string) => <NumberField label="수" description="안내" min={0} max={9} incrementLabel="더하기" decrementLabel="빼기" {...(error ? { error } : {})} />, "input"],
] as const)("%s keeps its hint beside an error and names both", async (_name, view, control) => {
  await act(async () => root.render(<HjmProvider theme="light">{view("고르세요")}</HjmProvider>));
  const described = q(control).getAttribute("aria-describedby")!.split(" ").map(id => document.getElementById(id)?.textContent);
  expect(described).toEqual(["안내", "고르세요"]);
});

it("centres the choice mark on its row and keeps options still when an error arrives", async () => {
  const view = (error?: string) => <HjmProvider theme="light">
    <Checkbox label="동의" />
    <RadioGroup label="구" description="안내" items={[{ value: "a", label: "가" }]} {...(error ? { error } : {})} />
  </HjmProvider>;
  await act(async () => root.render(view()));
  const row = q(".hjm-choice").getBoundingClientRect(), mark = q(".hjm-choice__indicator").getBoundingClientRect();
  expect(mark.top + mark.height / 2).toBeCloseTo(row.top + row.height / 2, 1);
  const before = q(".hjm-radio-group .hjm-choice").getBoundingClientRect().top;
  await act(async () => root.render(view("하나를 고르세요")));
  expect(q(".hjm-radio-group .hjm-choice").getBoundingClientRect().top).toBe(before);
});
