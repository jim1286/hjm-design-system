import type { ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Platform, TextInput } from "react-native";
import { afterEach, describe, expect, it } from "vitest";

import { NumberField } from "../src/number-field.js";
import { OtpField, TextField } from "../src/inputs.js";
import { HjmNativeProvider } from "../src/provider.js";

// 2026-12-16 Utilverse QA: an iOS number pad has no return key, so a typed number could only be left by tapping another
// field. The provider's keyboardDoneLabel becomes React Native's own number-pad done key on every HJM text input.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
});
function setOS(os: "ios" | "android" | "web") {
  Object.defineProperty(Platform, "OS", { configurable: true, value: os });
}
function render(node: ReactNode, keyboardDoneLabel?: string) {
  act(() => {
    renderer = create(<HjmNativeProvider reducedMotion {...(keyboardDoneLabel === undefined ? {} : { keyboardDoneLabel })}>{node}</HjmNativeProvider>);
  });
  return renderer!;
}
const editors = () => renderer!.root.findAllByType(TextInput);
const fields = <>
  <NumberField label="금액" min={0} max={1000} decrementLabel="빼기" incrementLabel="더하기" />
  <TextField label="전화" keyboardType="phone-pad" />
  <OtpField label="인증번호" length={6} />
</>;

describe("number pad done key", () => {
  it("labels the iOS done key of NumberField, TextField and OtpField from the provider", () => {
    setOS("ios");
    render(fields, "완료");
    expect(editors()).toHaveLength(3);
    for (const editor of editors()) expect(editor.props.inputAccessoryViewButtonLabel).toBe("완료");
  });

  it("leaves Android and Web alone: their keyboards have their own done key", () => {
    for (const os of ["android", "web"] as const) {
      setOS(os);
      render(fields, "완료");
      for (const editor of editors()) expect(editor.props).not.toHaveProperty("inputAccessoryViewButtonLabel");
      act(() => renderer!.unmount());
      renderer = undefined;
    }
  });

  it("draws no key without a product label, and a nested provider inherits the label", () => {
    setOS("ios");
    render(fields);
    for (const editor of editors()) expect(editor.props).not.toHaveProperty("inputAccessoryViewButtonLabel");
    act(() => renderer!.update(<HjmNativeProvider reducedMotion keyboardDoneLabel="Done">
      <HjmNativeProvider theme="dark">{fields}</HjmNativeProvider>
    </HjmNativeProvider>));
    for (const editor of editors()) expect(editor.props.inputAccessoryViewButtonLabel).toBe("Done");
  });

  it("lets a field's own label win and rejects an empty provider label", () => {
    setOS("ios");
    render(<TextField label="우편번호" keyboardType="number-pad" inputAccessoryViewButtonLabel="다음" />, "완료");
    expect(editors()[0]!.props.inputAccessoryViewButtonLabel).toBe("다음");
    expect(() => render(fields, " ")).toThrow(TypeError);
  });

  it("commits a NumberField through the key's blur", () => {
    setOS("ios");
    let committed: number | null = null;
    render(<NumberField label="금액" min={0} max={1000} step={10} decrementLabel="빼기" incrementLabel="더하기"
      onValueChange={(value) => { committed = value; }} />, "완료");
    const editor = () => editors()[0]!;
    act(() => editor().props.onFocus({}));
    act(() => editor().props.onChangeText("123"));
    // Off the step grid: typing reports the nearest grid value and leaves the text (resolveNumberFieldTypedValue,
    // 2026-12-19); the end of editing settles the text on it.
    expect(committed).toBe(120);
    expect(editor().props.value).toBe("123");
    // The key submits, then ends editing: React Native calls onSubmitEditing and then onBlur.
    act(() => editor().props.onSubmitEditing({}));
    act(() => editor().props.onBlur({}));
    expect(committed).toBe(120);
    expect(editor().props.value).toBe("120");
  });
});
