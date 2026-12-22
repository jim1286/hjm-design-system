import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { TextArea, TextField } from "../src/inputs.js";
import { NumberField } from "../src/number-field.js";
import { Combobox } from "../src/forms.js";
import { THEMES, withAlpha } from "@hjmds/design-contracts/colors";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer;
afterEach(() => act(() => tree?.unmount()));
const flatten = (style: unknown): Record<string, unknown> => Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : (style ?? {}) as Record<string, unknown>;
it('uses the product handwriting font for the editable value', () => {
  act(() => { tree = create(<HjmNativeProvider><TextArea label="Draft" contentFontFamily="DiairyHand" /></HjmNativeProvider>); });
  const input = tree.root.find(node => node.props.accessibilityLabel === 'Draft' && !!node.props.onChangeText);
  expect(flatten(input.props.style).fontFamily).toBe('DiairyHand');
});
it.each(["single", "multiline", "number"] as const)("%s keeps invalid thickness when disabled and restores the normal frame on recovery", kind => {
  const ui = (invalid: boolean, disabled = false) => <HjmNativeProvider theme="light">
    {kind === "multiline" ? <TextArea label="Draft" invalid={invalid} disabled={disabled} /> : kind === "number" ? <NumberField label="Draft" min={0} max={10} incrementLabel="Increase" decrementLabel="Decrease" disabled={disabled} {...(invalid ? { error: "Invalid" } : {})} /> : <TextField label="Draft" invalid={invalid} disabled={disabled} />}
  </HjmNativeProvider>;
  act(() => { tree = create(ui(false)); });
  const control = () => tree.root.findAllByType(View).find(node => typeof flatten(node.props.style).minHeight === "number" && typeof flatten(node.props.style).borderWidth === "number")!;
  const ring = () => tree.root.findAllByProps({ testID: "hjm-field-state-ring" }).filter(node => typeof node.type === "string")[0];
  const restingFrame = flatten(control().props.style);
  expect(restingFrame.borderWidth).toBe(1);
  expect(ring()).toBeUndefined();
  // The invalid width is drawn by the state ring over the frame; the frame itself never changes size (2026-12-13).
  for (const disabled of [false, true]) {
    act(() => tree.update(ui(true, disabled)));
    expect(flatten(control().props.style)).toMatchObject({ borderWidth: 1, minHeight: restingFrame.minHeight });
    expect(flatten(ring()!.props.style)).toMatchObject({ borderWidth: 2, borderColor: THEMES.light.danger });
  }
  act(() => tree.update(ui(false)));
  expect(flatten(control().props.style).borderWidth).toBe(1);
  expect(ring()).toBeUndefined();
});

it.each(["single", "multiline", "number"] as const)("%s focus draws the heavier brand stroke and halo without resizing the frame", kind => {
  const ui = (invalid: boolean) => <HjmNativeProvider theme="light">
    {kind === "multiline" ? <TextArea label="Draft" invalid={invalid} /> : kind === "number" ? <NumberField label="Draft" min={0} max={10} incrementLabel="Increase" decrementLabel="Decrease" {...(invalid ? { error: "Invalid" } : {})} /> : <TextField label="Draft" invalid={invalid} />}
  </HjmNativeProvider>;
  act(() => { tree = create(ui(false)); });
  const control = () => tree.root.findAllByType(View).find(node => typeof flatten(node.props.style).minHeight === "number" && typeof flatten(node.props.style).borderWidth === "number")!;
  const ring = () => tree.root.findAllByProps({ testID: "hjm-field-state-ring" }).filter(node => typeof node.type === "string")[0];
  const input = () => tree.root.find(node => node.props.accessibilityLabel === "Draft" && !!node.props.onChangeText);
  const resting = flatten(control().props.style);
  const restingInput = flatten(input().props.style);
  act(() => input().props.onFocus({}));
  const brand = THEMES.light[fieldRecipe.states.focused.border];
  expect(flatten(control().props.style)).toMatchObject({ borderWidth: resting.borderWidth, minHeight: resting.minHeight, borderColor: resting.borderColor });
  expect(flatten(input().props.style)).toMatchObject({ minHeight: restingInput.minHeight, paddingVertical: restingInput.paddingVertical });
  expect(flatten(ring()!.props.style)).toMatchObject({
    position: "absolute",
    borderColor: brand,
    borderWidth: fieldRecipe.states.focused.borderWidth,
    outlineColor: withAlpha(brand, fieldRecipe.focusHalo.opacity),
    outlineWidth: fieldRecipe.focusHalo.width,
    outlineOffset: 0,
  });
  // Invalid keeps priority while focused: danger stroke, halo in the danger colour.
  act(() => tree.update(ui(true)));
  expect(flatten(ring()!.props.style)).toMatchObject({
    borderColor: THEMES.light.danger,
    borderWidth: fieldRecipe.states.invalid.borderWidth,
    outlineColor: withAlpha(THEMES.light.danger, fieldRecipe.focusHalo.opacity),
  });
  act(() => input().props.onBlur({}));
  expect(flatten(ring()!.props.style).outlineWidth).toBeUndefined();
});

it("tints the caret and selection with the focus colour (the test platform is Android)", () => {
  act(() => { tree = create(<HjmNativeProvider theme="light"><TextField label="Draft" /></HjmNativeProvider>); });
  const input = tree.root.find(node => node.props.accessibilityLabel === "Draft" && !!node.props.onChangeText);
  const caret = THEMES.light[fieldRecipe.caret.color];
  expect(input.props).toMatchObject({
    cursorColor: caret,
    selectionHandleColor: caret,
    selectionColor: withAlpha(caret, fieldRecipe.caret.highlightOpacity),
  });
});

it("Combobox's query input takes the same focus ring over an unchanged frame", () => {
  act(() => { tree = create(<HjmNativeProvider theme="light">
    <Combobox label="City" clearLabel="Clear" dismissLabel="Close" emptyMessage="None" loadingMessage="Loading" openOnFocus={false}
      items={[{ id: "s", label: "Seoul", textValue: "Seoul" }]} />
  </HjmNativeProvider>); });
  const input = () => tree.root.find(node => node.props.accessibilityRole === "combobox" && !!node.props.onChangeText);
  const ring = () => tree.root.findAllByProps({ testID: "hjm-field-state-ring" }).filter(node => typeof node.type === "string")[0];
  expect(ring()).toBeUndefined();
  act(() => input().props.onFocus({}));
  expect(flatten(ring()!.props.style)).toMatchObject({ borderWidth: fieldRecipe.states.focused.borderWidth, outlineWidth: fieldRecipe.focusHalo.width });
  act(() => input().props.onBlur({}));
  expect(ring()).toBeUndefined();
});
