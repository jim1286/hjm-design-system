import { describe, expect, it } from "vitest";
import {
  clampToRange,
  commitNumberFieldInput,
  editGroupedNumberFieldText,
  groupNumberFieldDraft,
  numberFieldBehavior,
  numberFieldRecipe,
  parseNumberFieldInput,
  resolveNumberFieldDescriptor,
  isNumberFieldValueOutOfRange,
  resolveNumberFieldInputStepperState,
  resolveNumberFieldStepperState,
  isNumberFieldEditRefused,
  resolveNumberFieldTypedValue,
  snapToStep,
  stepNumberFieldInput,
  stepNumericValue,
  stepNumberFieldValue,
  ungroupNumberFieldText,
  validateNumberFieldDescriptor,
  validateNumericRangeConfig,
  type NumberFieldDescriptor,
  trimNumberFieldLeadingZeros,
} from "../src/number-field.js";

const base: NumberFieldDescriptor = { value: 50, min: 0, max: 100, step: 1 };

describe("numeric range judgment (shared with Slider)", () => {
  it("rejects ranges that cannot hold up", () => {
    expect(() => validateNumericRangeConfig({ min: 10, max: 5 })).toThrow(/greater than max/);
    expect(() => validateNumericRangeConfig({ min: 0, max: 10, step: 0 })).toThrow(
      /step must be greater than 0/,
    );
    expect(() => validateNumericRangeConfig({ min: 0, max: 10, step: -1 })).toThrow(
      /step must be greater than 0/,
    );
    expect(() =>
      validateNumericRangeConfig({ min: Number.NaN, max: 10 }),
    ).toThrow(/finite number/);
  });

  it("does not reject the ranges it must allow", () => {
    expect(() => validateNumericRangeConfig({ min: 0, max: 100 })).not.toThrow();
    expect(() => validateNumericRangeConfig({ min: 0, max: 1, step: 0.001 })).not.toThrow();
    expect(() => validateNumericRangeConfig({ min: 0, max: 10, step: 10 })).not.toThrow();
    // `max` follows data: one page left, or a balance smaller than the step.
    expect(() => validateNumericRangeConfig({ min: 1, max: 1 })).not.toThrow();
    expect(() => validateNumericRangeConfig({ min: 0, max: 10, step: 11 })).not.toThrow();
    expect(() => validateNumericRangeConfig({ min: -20, max: -10 })).not.toThrow();
  });

  it("clamps into range", () => {
    expect(clampToRange(150, { min: 0, max: 100 })).toBe(100);
    expect(clampToRange(-5, { min: 0, max: 100 })).toBe(0);
    expect(clampToRange(50, { min: 0, max: 100 })).toBe(50);
  });

  it("snaps to the nearest step without float drift", () => {
    expect(snapToStep(53, { min: 0, max: 100, step: 5 })).toBe(55);
    expect(snapToStep(0.3574, { min: 0, max: 1, step: 0.001 })).toBe(0.357);
    expect(snapToStep(0.999, { min: 0, max: 1, step: 0.001 })).toBe(0.999);
    expect(snapToStep(3.4e-7, { min: 0, max: 1e-6, step: 1e-7 })).toBe(3e-7);
    expect(snapToStep(1000, { min: 0, max: 100, step: 5 })).toBe(100);
  });

  it("rounds a value halfway between grid values away from zero, counted in exact decimals", () => {
    // 6.85 / 0.1 is 68.49999… in floats; the grid snapped a typed 6.85 to 6.8 (2026-12-19 Utilverse QA round 31).
    const tenths = { min: 0, max: 100, step: 0.1 } as const;
    expect(snapToStep(6.85, tenths)).toBe(6.9);
    expect(snapToStep(2.35, tenths)).toBe(2.4);
    expect(snapToStep(0.15, tenths)).toBe(0.2);
    expect(snapToStep(62.47, tenths)).toBe(62.5);
    expect(snapToStep(6.849, tenths)).toBe(6.8);
    expect(snapToStep(1.005, { min: 0, max: 10, step: 0.01 })).toBe(1.01);
    expect(snapToStep(1.0049, { min: 0, max: 10, step: 0.01 })).toBe(1);

    const signed = { min: -10, max: 10, step: 0.1 } as const;
    expect(snapToStep(-6.85, signed)).toBe(-6.9);
    expect(snapToStep(-2.35, signed)).toBe(-2.4);
    expect(snapToStep(-6.84, signed)).toBe(-6.8);

    const twentieths = { min: 0, max: 10, step: 0.05 } as const;
    expect(snapToStep(0.125, twentieths)).toBe(0.15);
    expect(snapToStep(1.025, twentieths)).toBe(1.05);
    expect(snapToStep(1.07, twentieths)).toBe(1.05);

    const quarters = { min: 0, max: 10, step: 0.25 } as const;
    expect(snapToStep(0.125, quarters)).toBe(0.25);
    expect(snapToStep(6.85, quarters)).toBe(6.75);
    expect(snapToStep(-0.375, { min: -10, max: 10, step: 0.25 })).toBe(-0.5);

    expect(commitNumberFieldInput("6.85", tenths)).toBe(6.9);
    expect(resolveNumberFieldTypedValue("6.85", { ...tenths, value: null })).toEqual({ value: 6.9, settle: false });
    expect(resolveNumberFieldTypedValue("62.47", { ...tenths, value: null })).toEqual({ value: 62.5, settle: false });
    expect(stepNumericValue(6.8, tenths, "increment")).toBe(6.9);
    expect(stepNumericValue(0.3, tenths, "decrement")).toBe(0.2);
  });

  it("preserves a fractional min as the origin of the step grid", () => {
    const fractionalOrigin = { min: 0.05, max: 1.05, step: 0.1 } as const;

    expect(snapToStep(0.15, fractionalOrigin)).toBe(0.15);
    expect(stepNumericValue(0.05, fractionalOrigin, "increment")).toBe(0.15);
    expect(stepNumericValue(0.25, fractionalOrigin, "decrement")).toBe(0.15);
    expect(commitNumberFieldInput("0.15", fractionalOrigin)).toBe(0.15);
  });

  it("steps an off-grid draft to the next boundary without skipping one", () => {
    const range = { min: 0, max: 10, step: 0.5 } as const;

    expect(stepNumericValue(4.26, range, "increment")).toBe(4.5);
    expect(stepNumericValue(4.26, range, "decrement")).toBe(4);
    expect(stepNumericValue(4.24, range, "increment")).toBe(4.5);
    expect(stepNumericValue(4.24, range, "decrement")).toBe(4);
    expect(stepNumberFieldInput("4.26", { ...range, value: 2 }, "increment")).toBe(4.5);
    expect(stepNumberFieldInput("4.24", { ...range, value: 2 }, "decrement")).toBe(4);
    expect(stepNumberFieldInput("draft", { ...range, value: 2 }, "increment")).toBe(2.5);
  });

  it("derives stepper availability from the visible draft", () => {
    const atMax = { value: 10, min: 0, max: 10, step: 1 } as const;
    const atMin = { ...atMax, value: 0 } as const;

    expect(resolveNumberFieldInputStepperState("4", atMax)).toEqual({
      incrementDisabled: false,
      decrementDisabled: false,
    });
    expect(resolveNumberFieldInputStepperState("6", atMin)).toEqual({
      incrementDisabled: false,
      decrementDisabled: false,
    });
    expect(resolveNumberFieldInputStepperState("999", atMin)).toEqual({
      incrementDisabled: true,
      decrementDisabled: false,
    });
    expect(resolveNumberFieldInputStepperState("draft", atMax)).toEqual({
      incrementDisabled: true,
      decrementDisabled: false,
    });
  });
});

describe("NumberField descriptor", () => {
  it("parses complete finite decimal drafts and preserves empty as null", () => {
    expect(parseNumberFieldInput("")).toBeNull();
    expect(parseNumberFieldInput("  -12.5  ")).toBe(-12.5);
    expect(parseNumberFieldInput("1e-7")).toBe(1e-7);
    expect(parseNumberFieldInput("-")).toBeUndefined();
    expect(parseNumberFieldInput("Infinity")).toBeUndefined();
    expect(parseNumberFieldInput("0x10")).toBeUndefined();
  });

  it("clamps and snaps complete drafts only at the commit boundary", () => {
    const range = { min: 0, max: 10, step: 0.5 } as const;
    expect(commitNumberFieldInput("", range)).toBeNull();
    expect(commitNumberFieldInput("4.26", range)).toBe(4.5);
    expect(commitNumberFieldInput("999", range)).toBe(10);
    expect(commitNumberFieldInput("draft", range)).toBeUndefined();
  });

  it("reports while typing the value blur would commit, keeping off-grid text (2026-12-19 QA round 29 B)", () => {
    const weight = { value: 62.4, min: 0, max: 300, step: 0.1 } as const;
    expect(resolveNumberFieldTypedValue("62.47", weight)).toEqual({ value: 62.5, settle: false });
    expect(resolveNumberFieldTypedValue("62.4", weight)).toEqual({ value: 62.4, settle: false });
    expect(resolveNumberFieldTypedValue("", weight)).toEqual({ value: null, settle: false });
    expect(resolveNumberFieldTypedValue("62.", weight)).toEqual({ value: 62, settle: false });
    expect(resolveNumberFieldTypedValue("-", weight)).toBeUndefined();
    expect(resolveNumberFieldTypedValue("999", weight)).toEqual({ value: 300, settle: true });
    // Below a positive min, more digits can still reach the range: nothing until blur.
    expect(resolveNumberFieldTypedValue("5", { value: 50, min: 20, max: 200 })).toBeUndefined();
    expect(resolveNumberFieldTypedValue("-5", { value: 0, min: -1, max: 10 })).toEqual({ value: -1, settle: true });
  });

  it("refuses digits added past a bound and lets a replaced or pasted number settle", () => {
    const pressure = { value: 140, min: 1, max: 999 };
    expect(isNumberFieldEditRefused("140", "1400", pressure)).toBe(true);
    expect(isNumberFieldEditRefused("140", "5140", pressure)).toBe(true);
    expect(isNumberFieldEditRefused("140", "14000", pressure)).toBe(true);
    expect(isNumberFieldEditRefused("", "9", { value: null, min: 0, max: 5 })).toBe(true);
    expect(isNumberFieldEditRefused("14", "140", pressure)).toBe(false);
    expect(isNumberFieldEditRefused("140", "2500", pressure)).toBe(false);
    expect(isNumberFieldEditRefused("", "2500", pressure)).toBe(false);
    expect(isNumberFieldEditRefused("0", "999999999990", { value: 0, min: 0, max: 30 })).toBe(false);
    expect(isNumberFieldEditRefused("50", "501", { value: 50, min: 0, max: 30 })).toBe(false);
  });

  it("keeps value and range validation independent, and allows an unset value", () => {
    expect(() => validateNumberFieldDescriptor(base)).not.toThrow();
    expect(() => validateNumberFieldDescriptor({ ...base, value: null })).not.toThrow();
    expect(() => validateNumberFieldDescriptor({ ...base, value: 0 })).not.toThrow();
    expect(() => validateNumberFieldDescriptor({ ...base, value: 100 })).not.toThrow();
  });

  it("rejects a value outside its own range", () => {
    expect(() => validateNumberFieldDescriptor({ ...base, value: 101 })).not.toThrow();
    expect(() => validateNumberFieldDescriptor({ ...base, value: Number.NaN })).toThrow(/finite/);
  });

  it("keeps a value outside the range and offers only the step that leads back (2026-12-24 Utilverse)", () => {
    const held = { value: 40, min: 0, max: 1 };
    expect(isNumberFieldValueOutOfRange(held)).toBe(true);
    expect(isNumberFieldValueOutOfRange({ ...held, value: null })).toBe(false);
    expect(resolveNumberFieldDescriptor(held).value).toBe(40);
    expect(resolveNumberFieldInputStepperState("40", held)).toEqual({ incrementDisabled: true, decrementDisabled: false });
    expect(stepNumberFieldInput("40", held, "decrement")).toBe(1);
    // One selectable number: both steps are off once the value is it.
    const single = { value: 40, min: 1, max: 1 };
    expect(resolveNumberFieldInputStepperState("40", single)).toEqual({ incrementDisabled: true, decrementDisabled: false });
    expect(stepNumberFieldInput("40", single, "decrement")).toBe(1);
    expect(resolveNumberFieldInputStepperState("1", { ...single, value: 1 })).toEqual({ incrementDisabled: true, decrementDisabled: true });
  });

  it("resolves a default step", () => {
    expect(resolveNumberFieldDescriptor({ value: 3, min: 0, max: 10 }).step).toBe(1);
  });

  it("disables only the stepper direction at its boundary, and neither when empty", () => {
    expect(resolveNumberFieldStepperState({ ...base, value: 0 })).toEqual({
      incrementDisabled: false,
      decrementDisabled: true,
    });
    expect(resolveNumberFieldStepperState({ ...base, value: 100 })).toEqual({
      incrementDisabled: true,
      decrementDisabled: false,
    });
    expect(resolveNumberFieldStepperState({ ...base, value: 50 })).toEqual({
      incrementDisabled: false,
      decrementDisabled: false,
    });
    expect(resolveNumberFieldStepperState({ ...base, value: null })).toEqual({
      incrementDisabled: false,
      decrementDisabled: false,
    });
  });

  it("steps from empty as if it were 0, then clamps into the range", () => {
    expect(stepNumberFieldValue({ ...base, value: null }, "increment")).toBe(1);
    expect(stepNumberFieldValue({ ...base, value: null }, "decrement")).toBe(0);
    // 2026-12-19 Utilverse QA round 27: a score field (min -100,000) jumped to -100,000 on its first +.
    const score = { min: -100_000, max: 100_000, step: 1, value: null } as const;
    expect(stepNumberFieldValue(score, "increment")).toBe(1);
    expect(stepNumberFieldValue(score, "decrement")).toBe(-1);
    expect(stepNumberFieldInput("", score, "increment")).toBe(1);
    // 0 outside the range: the first press lands on the nearest end.
    expect(stepNumberFieldValue({ min: 20, max: 200, step: 0.1, value: null }, "increment")).toBe(20);
    expect(stepNumberFieldValue({ min: 20, max: 200, step: 0.1, value: null }, "decrement")).toBe(20);
    expect(stepNumberFieldValue({ min: -50, max: -5, step: 1, value: null }, "increment")).toBe(-5);
  });

  it("steps and clamps at the boundary instead of overshooting", () => {
    expect(stepNumberFieldValue({ ...base, value: 50 }, "increment")).toBe(51);
    expect(stepNumberFieldValue({ ...base, value: 100 }, "increment")).toBe(100);
    expect(stepNumberFieldValue({ ...base, value: 0 }, "decrement")).toBe(0);
  });
});

describe("NumberField stepperStep (2026-12-18)", () => {
  const amount = { min: 0, max: 1_000_000, step: 1, stepperStep: 1000 } as const;

  it("adds the stepper amount to a typed value instead of snapping it to the stepper grid", () => {
    expect(stepNumberFieldInput("38500", { ...amount, value: null }, "increment")).toBe(39_500);
    expect(stepNumberFieldInput("38500", { ...amount, value: null }, "decrement")).toBe(37_500);
    expect(stepNumberFieldValue({ ...amount, value: 38_500 }, "increment")).toBe(39_500);
    // Typed values still snap to step, not to stepperStep.
    expect(commitNumberFieldInput("38500", amount)).toBe(38_500);
  });

  it("clamps at the range and steps from empty as if it were 0", () => {
    expect(stepNumberFieldValue({ ...amount, value: 999_500 }, "increment")).toBe(1_000_000);
    expect(stepNumberFieldValue({ ...amount, value: 300 }, "decrement")).toBe(0);
    expect(stepNumberFieldValue({ ...amount, value: null }, "increment")).toBe(1000);
    // r26 QA: 남은 양 (min 0, stepperStep 0.5) took three presses to reach 1kg because the first one landed on min.
    expect(stepNumberFieldValue({ min: 0, max: 100, step: 0.1, stepperStep: 0.5, value: null }, "increment")).toBe(0.5);
  });

  it("keeps a decimal grid exact", () => {
    expect(stepNumberFieldValue({ min: 0, max: 10, step: 0.1, stepperStep: 0.5, value: 1.3 }, "increment")).toBe(1.8);
  });

  it("rejects an amount off the step grid, or below step", () => {
    expect(() => validateNumberFieldDescriptor({ value: null, min: 0, max: 100, step: 2, stepperStep: 3 })).toThrow(RangeError);
    expect(() => validateNumberFieldDescriptor({ value: null, min: 0, max: 100, step: 2, stepperStep: 1 })).toThrow(RangeError);
    expect(() => validateNumberFieldDescriptor({ value: null, min: 0, max: 100, stepperStep: 0 })).toThrow(RangeError);
    expect(() => validateNumberFieldDescriptor({ value: null, min: 0, max: 100, stepperStep: 200 })).not.toThrow();
    expect(stepNumberFieldValue({ value: 0, min: 0, max: 500, stepperStep: 1000 }, "increment")).toBe(500);
    expect(() => validateNumberFieldDescriptor({ value: null, min: 0, max: 10, step: 0.1, stepperStep: 0.3 })).not.toThrow();
  });

  it("without stepperStep steps to the next step boundary, as before", () => {
    expect(stepNumberFieldInput("1.5", { value: null, min: 0, max: 10 }, "increment")).toBe(2);
  });
});

describe("NumberField visual and behavior contract", () => {
  it("gives both stepper buttons a 44-unit target and disables by opacity only alongside a state change", () => {
    expect(numberFieldRecipe.stepper.minTarget).toBe(44);
    expect(numberFieldRecipe.sizes.medium.stepperDiameter).toBeGreaterThanOrEqual(44);
    expect(numberFieldRecipe.frame.minHeight).toBe(48);
  });

  it("exposes validation as a NumberField-only axis and repeats a held stepper as the same step", () => {
    expect(numberFieldBehavior.stateAxes.validation).toEqual(["valid", "invalid"]);
    expect(numberFieldBehavior.stateAxes.value).toEqual(["empty", "filled"]);
    expect(numberFieldBehavior.scenarios).toContain(
      "holding-a-stepper-repeats-the-same-step-and-stops-on-release-or-at-the-bound",
    );
    expect(numberFieldBehavior.native.actions).not.toContain("repeat");
  });
});

describe("NumberField thousands grouping (display only)", () => {
  it("groups the integer digits of a draft and leaves the rest as typed", () => {
    expect(groupNumberFieldDraft("100000")).toBe("100,000");
    expect(groupNumberFieldDraft("1234567.891")).toBe("1,234,567.891");
    expect(groupNumberFieldDraft("-1234")).toBe("-1,234");
    expect(groupNumberFieldDraft("+1234.")).toBe("+1,234.");
    expect(groupNumberFieldDraft("999")).toBe("999");
    // Empty, incomplete, exponent and invalid drafts are shown as they are, so blur parses the same text.
    for (const draft of ["", "-", ".5", "1e5", "1.2e+21", "12a"]) expect(groupNumberFieldDraft(draft)).toBe(draft);
    expect(ungroupNumberFieldText("1,234,567.5")).toBe("1234567.5");
    expect(parseNumberFieldInput(ungroupNumberFieldText(groupNumberFieldDraft("1234567.5")))).toBe(1234567.5);
  });

  it("keeps the caret on the digit just typed while commas appear and move", () => {
    // Typing at the end: the host's caret is unknown (Native), the common prefix places it at the end.
    expect(editGroupedNumberFieldText("100", "1000")).toEqual({ draft: "1000", text: "1,000", caret: 5 });
    expect(editGroupedNumberFieldText("10,000", "10,0000")).toEqual({ draft: "100000", text: "100,000", caret: 7 });
    // Typing in the middle (Web gives the caret): "1,0|00" + "5" stays right after the 5.
    expect(editGroupedNumberFieldText("1,000", "1,0500", 4)).toEqual({ draft: "10500", text: "10,500", caret: 4 });
    // Without a caret the edited span is inferred from the unchanged suffix.
    expect(editGroupedNumberFieldText("1,000", "1,0500")).toEqual({ draft: "10500", text: "10,500", caret: 4 });
    // Deleting a digit pulls the comma back.
    expect(editGroupedNumberFieldText("1,000", "1,00")).toEqual({ draft: "100", text: "100", caret: 3 });
  });

  it("drops leading zeros left of the caret while typing and keeps the zeros right of it", () => {
    expect(trimNumberFieldLeadingZeros("052")).toBe("52");
    expect(trimNumberFieldLeadingZeros("-07")).toBe("-7");
    expect(trimNumberFieldLeadingZeros("00")).toBe("0");
    expect(trimNumberFieldLeadingZeros("0.5")).toBe("0.5");
    expect(trimNumberFieldLeadingZeros("0")).toBe("0");
    // "1|000" lost its 1: the zeros wait for the next digit.
    expect(trimNumberFieldLeadingZeros("000", 0)).toBe("000");
    // A grouped field types "5" after a 0 value: "05" shows as "5" with the caret after it.
    expect(editGroupedNumberFieldText("0", "05")).toEqual({ draft: "5", text: "5", caret: 1 });
  });

  it("removes the separated digit when only a comma was deleted", () => {
    // "1,|000" backspace removes the 1, not nothing.
    expect(editGroupedNumberFieldText("1,000", "1000", 1)).toEqual({ draft: "000", text: "000", caret: 0 });
    // Forward Delete on Web from "1|,000" removes the first 0.
    expect(editGroupedNumberFieldText("1,000", "1000", 1, "forward")).toEqual({ draft: "100", text: "100", caret: 1 });
  });

  it("keeps every digit when the same amount without commas replaces the text", () => {
    expect(editGroupedNumberFieldText("10,000", "10000", 5)).toEqual({ draft: "10000", text: "10,000", caret: 6 });
    expect(editGroupedNumberFieldText("42,000", "42000", 5)).toEqual({ draft: "42000", text: "42,000", caret: 6 });
    // The caret where the comma was is still a deletion.
    expect(editGroupedNumberFieldText("10,000", "10000", 2)).toEqual({ draft: "1000", text: "1,000", caret: 1 });
  });

  it("reads a pasted grouped amount, decimals and signs as the same number", () => {
    expect(editGroupedNumberFieldText("", "1,234,567")).toEqual({ draft: "1234567", text: "1,234,567", caret: 9 });
    expect(editGroupedNumberFieldText("", "38500.75")).toEqual({ draft: "38500.75", text: "38,500.75", caret: 9 });
    expect(editGroupedNumberFieldText("", "-")).toEqual({ draft: "-", text: "-", caret: 1 });
    expect(editGroupedNumberFieldText("-", "-1234")).toEqual({ draft: "-1234", text: "-1,234", caret: 6 });
    // A typed comma is not significant: it changes nothing.
    expect(editGroupedNumberFieldText("100", "100,")).toEqual({ draft: "100", text: "100", caret: 3 });
    // Text the parser rejects stays as typed for blur to restore, as without grouping.
    expect(editGroupedNumberFieldText("", "₩1,000")).toEqual({ draft: "₩1000", text: "₩1000", caret: 5 });
    expect(commitNumberFieldInput(editGroupedNumberFieldText("", "1,234.5").draft, { min: 0, max: 10_000, step: 0.1 })).toBe(1234.5);
  });

  it("defaults to the previous look: no grouping, steppers visible", () => {
    expect(numberFieldRecipe.defaults).toMatchObject({ grouping: "none", stepperVisibility: "visible" });
    expect(numberFieldRecipe.stepperless.paddingHorizontal).toBe(numberFieldRecipe.frame.paddingHorizontal);
  });
});
