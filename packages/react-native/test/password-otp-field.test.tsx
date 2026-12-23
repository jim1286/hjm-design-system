import type { ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Platform, StyleSheet, TextInput } from "react-native";
import { describe, expect, it, vi } from "vitest";

import { HjmNativeProvider, OtpField, PasswordField } from "../src/index.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(node: ReactNode): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">{node}</HjmNativeProvider>,
      { createNodeMock: () => ({ setNativeProps: vi.fn() }) },
    );
  });
  return renderer!;
}

function byLabel(renderer: ReactTestRenderer, label: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === label);
}

describe("Native PasswordField", () => {
  it("translates autofill and toggles secure entry without changing value", () => {
    const onValueChange = vi.fn();
    const onRevealedChange = vi.fn();
    const renderer = render(
      <PasswordField
        autofillHint="new"
        concealLabel="비밀번호 숨기기"
        defaultValue="secret-value"
        label="비밀번호"
        onRevealedChange={onRevealedChange}
        onValueChange={onValueChange}
        revealLabel="비밀번호 보기"
      />,
    );
    const input = renderer.root.findByType(TextInput);
    expect(input.props.secureTextEntry).toBe(true);
    expect(input.props.autoComplete).toBe("new-password");
    expect(input.props.textContentType).toBe("newPassword");

    // A plain action button: the label carries the next action, not a selected state.
    expect(byLabel(renderer, "비밀번호 보기").props.accessibilityState?.selected).toBeUndefined();
    act(() => byLabel(renderer, "비밀번호 보기").props.onPress());

    expect(renderer.root.findByType(TextInput).props.secureTextEntry).toBe(false);
    expect(renderer.root.findByType(TextInput).props.value).toBe("secret-value");
    expect(byLabel(renderer, "비밀번호 숨기기").props.accessibilityState?.selected).toBeUndefined();
    expect(onRevealedChange).toHaveBeenLastCalledWith(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Native OtpField", () => {
  it.each(["boxes", "underline"] as const)("uses one accessible TextInput and sanitizes the complete value (%s)", (presentation) => {
    const onValueChange = vi.fn();
    const onComplete = vi.fn();
    const renderer = render(
      <OtpField
        presentation={presentation}
        accessibilityLabel="인증번호"
        length={6}
        onComplete={onComplete}
        onValueChange={onValueChange}
      />,
    );
    expect(renderer.root.findAllByType(TextInput)).toHaveLength(1);
    const input = renderer.root.findByType(TextInput);
    // UIKit treats alpha <= 0.01 as non-interactive even when the input is accessible.
    expect(StyleSheet.flatten(input.props.style).opacity ?? 1).toBeGreaterThan(0.01);
    // Decorative slots cover Android composing text without stealing input taps.
    const slots = renderer.root.findAll((node) =>
      node.props.pointerEvents === "none" &&
      node.props.importantForAccessibility === "no-hide-descendants" &&
      node.props.accessible === false,
    );
    expect(slots.length).toBeGreaterThanOrEqual(6);
    expect(Object.assign({}, ...slots[0]!.props.style.filter(Boolean)).zIndex)
      .toBeGreaterThan(StyleSheet.flatten(input.props.style).zIndex);
    expect(input.props.keyboardType).toBe("number-pad");
    expect(input.props.textContentType).toBe("oneTimeCode");

    act(() => input.props.onChangeText("12-3a4567"));

    expect(renderer.root.findByType(TextInput).props.value).toBe("123456");
    expect(onValueChange).toHaveBeenLastCalledWith("123456");
    expect(onComplete).toHaveBeenLastCalledWith("123456");
    expect(renderer.root.findAll((node) => node.props.accessible === false).length)
      .toBeGreaterThanOrEqual(6);
  });
});

it('keeps a non-account secret masked without requesting OS credential autofill', () => {
  const renderer = render(<PasswordField label="Wi-Fi 비밀번호" value="sample-wifi-secret" autofillHint="none" revealLabel="표시" concealLabel="숨기기" />);
  const input = renderer.root.findByType(TextInput);
  expect(input.props.autoComplete).toBe('off');
  expect(input.props.textContentType).toBe('none');
  expect(input.props.importantForAutofill).toBe('no');
  expect(input.props.secureTextEntry).toBe(true);
  act(() => renderer.unmount());
});

it("keeps one Latin keyboard on iOS whether the password is hidden or shown, unless the product names another", () => {
  const os = Platform.OS;
  const field = (props: object = {}) => <PasswordField autofillHint="new" label="Password" defaultValue="secret" revealLabel="Show" concealLabel="Hide" {...props} />;
  const keyboard = (renderer: ReactTestRenderer) => renderer.root.findByType(TextInput).props.keyboardType;
  try {
    Platform.OS = "ios";
    const own = render(field());
    const input = own.root.findByType(TextInput);
    expect(keyboard(own)).toBe("ascii-capable");
    act(() => byLabel(own, "Show").props.onPress());
    expect(own.root.findByType(TextInput)).toBe(input);
    expect([input.props.keyboardType, input.props.secureTextEntry, input.props.value]).toEqual(["ascii-capable", false, "secret"]);
    const product = render(field({ keyboardType: "number-pad" }));
    expect(keyboard(product)).toBe("number-pad");
    Platform.OS = "android";
    const android = render(field({ defaultRevealed: true }));
    expect(keyboard(android)).toBeUndefined();
    for (const renderer of [own, product, android]) act(() => renderer.unmount());
  } finally { Platform.OS = os; }
});

it("puts the caret back where it was after the password is shown", () => {
  vi.useFakeTimers();
  try {
    const setNativeProps = vi.fn();
    let renderer!: ReactTestRenderer;
    act(() => { renderer = create(<HjmNativeProvider><PasswordField autofillHint="new" label="Password" defaultValue="secret" revealLabel="Show" concealLabel="Hide" /></HjmNativeProvider>, { createNodeMock: () => ({ setNativeProps }) }); });
    act(() => renderer.root.findByType(TextInput).props.onSelectionChange({ nativeEvent: { selection: { start: 2, end: 2 } } }));
    act(() => byLabel(renderer, "Show").props.onPress());
    act(() => { vi.runAllTimers(); });
    expect(setNativeProps).toHaveBeenLastCalledWith({ selection: { start: 2, end: 2 } });
    act(() => renderer.unmount());
  } finally { vi.useRealTimers(); }
});
