import type { ColorReference } from "./color-references.js";
import type { BehaviorContract } from "./behaviors.js";
import {
  fieldFrameContract,
  focusIndicatorContract,
  formSupportContract,
} from "./component-contracts.js";
import { control, opacity, spacing, type TextVariant } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

/**
 * Shared by NumberField and Slider: both solve "pick a number within a range."
 * Keeping min/max/step/value judgment in one place keeps the two components
 * from drifting into two different meanings of the same numeric domain.
 */
export type NumericRangeConfig = Readonly<{
  min: number;
  max: number;
  step?: number;
}>;

export const numericRangeDefaults = {
  step: 1,
} as const satisfies Readonly<{ step: number }>;

export function assertFiniteNumber(value: number, field: string): void {
  if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value)) {
    throw new TypeError(`${field} must be a finite number`);
  }
}

/**
 * Rejects only what is wrong however the data moves. `max` often follows data (one page left, a balance of 500 beside a
 * stepper of 1,000), so a range of one number and a step wider than the range are drawn: snapping still ends inside.
 */
export function validateNumericRangeConfig(config: NumericRangeConfig): void {
  assertFiniteNumber(config.min, "min");
  assertFiniteNumber(config.max, "max");
  if (config.min > config.max) {
    throw new RangeError("min must not be greater than max");
  }
  const step = config.step ?? numericRangeDefaults.step;
  assertFiniteNumber(step, "step");
  if (step <= 0) {
    throw new RangeError("step must be greater than 0");
  }
}

/** Number of decimal digits a finite numeric boundary carries. */
function decimalPrecision(value: number): number {
  const [coefficient = "", exponentText] = value.toString().toLowerCase().split("e");
  const dotIndex = coefficient.indexOf(".");
  const fractionDigits = dotIndex === -1 ? 0 : coefficient.length - dotIndex - 1;
  const exponent = exponentText === undefined ? 0 : Number(exponentText);
  return Math.max(0, fractionDigits - exponent);
}

/**
 * `value` × 10^`places` as an exact integer, read from the shortest decimal that round-trips (`String(value)`, which is
 * what the person typed: "6.85"). `places` must be at least `decimalPrecision(value)`. BigInt keeps values whose
 * scaled digits pass 2^53 exact.
 */
function scaledDecimal(value: number, places: number): bigint {
  const [coefficient = "0", exponentText] = value.toString().toLowerCase().split("e");
  const exponent = exponentText === undefined ? 0 : Number(exponentText);
  const negative = coefficient.startsWith("-");
  const unsigned = negative ? coefficient.slice(1) : coefficient;
  const dotIndex = unsigned.indexOf(".");
  const digits = dotIndex === -1 ? unsigned : unsigned.slice(0, dotIndex) + unsigned.slice(dotIndex + 1);
  const fractionDigits = dotIndex === -1 ? 0 : unsigned.length - dotIndex - 1;
  const magnitude = BigInt(digits) * BigInt(10) ** BigInt(places + exponent - fractionDigits);
  return negative ? -magnitude : magnitude;
}

export function clampToRange(value: number, config: NumericRangeConfig): number {
  validateNumericRangeConfig(config);
  assertFiniteNumber(value, "value");
  return Math.min(config.max, Math.max(config.min, value));
}

/**
 * Snaps to the nearest step from `min`, then clamps into [min, max]. The grid is counted in exact decimal integers at
 * the finest precision of value, min and step: dividing the floats rounded 6.85 / 0.1 = 68.49999… down, saving a typed
 * 6.85 as 6.8 while 2.35 / 0.1 = 23.500…04 went up to 2.4 (2026-12-19 Utilverse QA round 31). A value exactly halfway between two
 * grid values goes to the one farther from zero, as written rounding does (6.85 → 6.9, −6.85 → −6.9).
 */
export function snapToStep(value: number, config: NumericRangeConfig): number {
  validateNumericRangeConfig(config);
  assertFiniteNumber(value, "value");
  const step = config.step ?? numericRangeDefaults.step;
  const places = Math.max(decimalPrecision(config.min), decimalPrecision(step), decimalPrecision(value));
  const scaledValue = scaledDecimal(value, places);
  const scaledMin = scaledDecimal(config.min, places);
  const scaledStep = scaledDecimal(step, places);
  const offset = scaledValue - scaledMin;
  let below = offset / scaledStep;
  if (offset % scaledStep < BigInt(0)) below -= BigInt(1);
  const twiceRemainder = BigInt(2) * (offset - below * scaledStep);
  const steps =
    twiceRemainder > scaledStep || (twiceRemainder === scaledStep && scaledValue >= BigInt(0)) ? below + BigInt(1) : below;
  const snapped = Number(`${scaledMin + steps * scaledStep}e-${places}`);
  return clampToRange(snapped, config);
}

/** Move to the next valid grid boundary in the requested direction. */
export function stepNumericValue(
  value: number,
  config: NumericRangeConfig,
  direction: "increment" | "decrement",
): number {
  const snapped = snapToStep(value, config);
  if (direction === "increment" && snapped > value) return snapped;
  if (direction === "decrement" && snapped < value) return snapped;
  const step = config.step ?? numericRangeDefaults.step;
  const delta = direction === "increment" ? step : -step;
  return snapToStep(value + delta, config);
}

/**
 * `null` means no value has been entered yet — distinct from any in-range
 * number, including `min`. Products decide whether empty is allowed to submit.
 */
export type NumberFieldValue = number | null;

/**
 * Parses the renderer's editable text without guessing at locale, currency,
 * or unit formatting. Empty text is a first-class `null` value; `undefined`
 * means the draft is not a complete finite decimal number yet.
 *
 * Exponent notation is accepted because `String(number)` may produce it for
 * very small or large finite values. Renderers keep incomplete drafts such as
 * `-` or `1e` locally and only commit once this parser succeeds.
 */
export function parseNumberFieldInput(input: string): NumberFieldValue | undefined {
  const normalized = input.trim();
  if (normalized.length === 0) return null;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)) {
    return undefined;
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Turns an editable draft into a model value at blur/submit boundaries.
 * Direct input is clamped and snapped with the same range math used by the
 * steppers and Slider. Invalid/incomplete text remains `undefined`, allowing a
 * renderer to restore the last committed value without inventing an error.
 */
export function commitNumberFieldInput(
  input: string,
  config: NumericRangeConfig,
): NumberFieldValue | undefined {
  validateNumericRangeConfig(config);
  const parsed = parseNumberFieldInput(input);
  if (parsed === undefined || parsed === null) return parsed;
  return snapToStep(parsed, config);
}

export type NumberFieldTypedValue = Readonly<{
  /** The value to report now: what blur would commit for this text. */
  value: NumberFieldValue;
  /** `true`: the field also shows `value` in place of the typed text (past a bound that more typing only moves from). */
  settle: boolean;
}>;

/**
 * What one keystroke reports, before any blur. React Native gives no blur when another button is pressed with the
 * keyboard up (every HJM ScreenLayout and Sheet keeps taps, keyboardShouldPersistTaps), so a save reads the value from
 * this, never from blur. It is the value blur would commit: text off the `step` grid reports its nearest grid value
 * while the text stays as typed (62.47 at step 0.1 reports 62.5; reporting the last on-grid value saved 62.4, 2026-12-19
 * Utilverse QA round 29 B). Text past a bound that more typing can only move further from (above a non-negative max,
 * below a non-positive min) settles on that bound, text included, unless the field refuses the edit
 * (`isNumberFieldEditRefused`) (999999999990 saved as 0, 2026-12-09 QA; user
 * decision). Incomplete text, and text below min (or above a negative max) that more digits can still bring into the
 * range, report nothing (`undefined`) until blur. The owner then still holds the value from before that text, so
 * renderers tell it with `onDraftValidityChange(false)` (min 1 showing "0" saved 1, 2026-12-20 Utilverse QA round 35 B).
 */
export function resolveNumberFieldTypedValue(
  input: string,
  descriptor: NumberFieldDescriptor,
): NumberFieldTypedValue | undefined {
  validateNumberFieldDescriptor(descriptor);
  const parsed = parseNumberFieldInput(input);
  if (parsed === undefined) return undefined;
  if (parsed === null) return { value: null, settle: false };
  const value = snapToStep(parsed, descriptor);
  if ((parsed > descriptor.max && descriptor.max >= 0) || (parsed < descriptor.min && descriptor.min <= 0)) {
    return { value, settle: true };
  }
  if (parsed < descriptor.min || parsed > descriptor.max) return undefined;
  return { value, settle: false };
}

/**
 * Whether an edit only adds digits that carry the number past its bound: the field then keeps what it showed. Settling
 * on the bound there replaced a finished 140 with 999 when 0 was pressed once too often, a wrong value that no range
 * check can tell (2026-12-30 Utilverse QA; owner decision, narrowing that of 2026-12-09). Text that replaces the number
 * or fills an empty or 0 field (a paste) has no number to keep and still settles (`resolveNumberFieldTypedValue`), except
 * a single digit, which is a keystroke. Several digits may arrive in one edit when typing outruns the restored text.
 * Both drafts are without separators.
 */
export function isNumberFieldEditRefused(previousDraft: string, nextDraft: string, descriptor: NumberFieldDescriptor): boolean {
  if (resolveNumberFieldTypedValue(nextDraft, descriptor)?.settle !== true) return false;
  // A given value already outside the range is corrected by typing, not kept.
  if (resolveNumberFieldTypedValue(previousDraft, descriptor)?.settle === true) return false;
  if (/^\d$/.test(nextDraft)) return true;
  if (!parseNumberFieldInput(previousDraft)) return false;
  const added = nextDraft.length - previousDraft.length;
  if (added <= 0) return false;
  const end = inferNumberFieldEditCaret(previousDraft, nextDraft);
  return nextDraft.slice(0, end - added) + nextDraft.slice(end) === previousDraft;
}

/**
 * Digit grouping shown while editing (2026-12-13 Utilverse 더치페이 QA: "100000" could not be read at a glance as
 * 100,000). `thousands` inserts the ASCII comma every three integer digits. It is the counterpart of the parser's
 * ASCII "." decimal point, so the grammar stays locale-neutral: locale separators (de "1.000,5", fr thin spaces) remain
 * out of scope, as the contract doc states. The comma is display only: the model value, `onValueChange` and the draft
 * that `parseNumberFieldInput` reads never contain it.
 */
export type NumberFieldGrouping = "none" | "thousands";
export type NumberFieldStepperVisibility = "visible" | "hidden";
export const numberFieldGroupSeparator = ",";

/**
 * Drops zeros in front of the first significant integer digit that sit left of the caret ("052|" → "52", "-07|" → "-7",
 * "00|" → "0"), keeping the one zero before a point ("0.5"). Zeros right of the caret stay: deleting the 1 of "1|000"
 * leaves "000" for the next digit typed there. Blur already read "052" as 52, but the field showed "052" until then, so
 * a digit typed beside a 0 placeholder read as 520 (2026-12-18 Utilverse QA round 17, 분 칸). `caret` defaults to the end.
 */
export function trimNumberFieldLeadingZeros(draft: string, caret: number = draft.length): string {
  const match = /^(\s*[+-]?)(0+)(?=\d)/.exec(draft);
  if (!match) return draft;
  const [, sign = "", zeros = ""] = match;
  const removed = Math.min(zeros.length, Math.max(0, caret - sign.length));
  return removed === 0 ? draft : sign + draft.slice(sign.length + removed);
}

/**
 * Where the caret is after an edit the host reported without it (React Native's onChangeText): the end of the edited
 * span, from the longest common prefix and then the common suffix of the rest, so typing at the end lands at the end.
 */
export function inferNumberFieldEditCaret(previousText: string, nextText: string): number {
  const shorter = Math.min(previousText.length, nextText.length);
  let prefix = 0;
  while (prefix < shorter && previousText[prefix] === nextText[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < shorter - prefix && previousText[previousText.length - 1 - suffix] === nextText[nextText.length - 1 - suffix]) suffix += 1;
  return nextText.length - suffix;
}

/** Removes grouping separators from text the field shows (or the person pasted), giving the draft the parser reads. */
export function ungroupNumberFieldText(text: string): string {
  return text.split(numberFieldGroupSeparator).join("");
}

/**
 * Inserts the separator into the integer digits of a draft. Only a sign, digits and an optional decimal tail are
 * grouped; exponent forms and incomplete or invalid text are shown as they are, so grouping never changes what blur
 * will parse.
 */
export function groupNumberFieldDraft(draft: string): string {
  const match = /^(\s*[+-]?)(\d+)(\.\d*)?(\s*)$/.exec(draft);
  if (!match) return draft;
  const [, sign = "", digits = "", fraction = "", trailing = ""] = match;
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, numberFieldGroupSeparator)}${fraction}${trailing}`;
}

export type NumberFieldGroupedEdit = Readonly<{
  /** The draft without separators: what parse/commit read. */
  draft: string;
  /** What the field shows. */
  text: string;
  /** Caret position in `text`. */
  caret: number;
}>;

function caretAfterSignificant(text: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] !== numberFieldGroupSeparator) seen += 1;
    if (seen === count) return index + 1;
  }
  return text.length;
}

/**
 * Resolves one edit of a grouped field. `previousText` is what the field showed, `nextText` what the host reports
 * after the keystroke or paste, `caret` the caret in `nextText` when the host knows it (Web `selectionStart`, Native
 * the change event's `selection`).
 * Without it the caret is the end of the edited span: the longest common prefix, then the common suffix of the rest,
 * which lands typing at the end on the end. The caret keeps its place among digits, so a separator appearing or moving
 * to its left does not push it off the digit just typed. Removing only a separator (backspace right after a comma)
 * removes the digit it separated, `deletion` saying on which side (forward Delete on Web; mobile keyboards only
 * delete backward), instead of a keystroke that changes nothing. The caret tells that apart from "10000" pasted over
 * "10,000", which leaves the same text: a deletion leaves the caret where the comma was, a paste after what it put in
 * (2026-12-25: that paste became 1,000).
 */
export function editGroupedNumberFieldText(
  previousText: string,
  nextText: string,
  caret?: number,
  deletion: "backward" | "forward" = "backward",
): NumberFieldGroupedEdit {
  const editedAt = inferNumberFieldEditCaret(previousText, nextText);
  let caretInNext = caret ?? editedAt;
  caretInNext = Math.max(0, Math.min(nextText.length, caretInNext));
  let significant = ungroupNumberFieldText(nextText.slice(0, caretInNext)).length;
  let draft = ungroupNumberFieldText(nextText);
  const separatorOnlyRemoved =
    nextText.length === previousText.length - 1 && draft === ungroupNumberFieldText(previousText) && caretInNext === editedAt;
  if (separatorOnlyRemoved) {
    if (deletion === "backward" && significant > 0) {
      draft = draft.slice(0, significant - 1) + draft.slice(significant);
      significant -= 1;
    } else if (deletion === "forward" && significant < draft.length) {
      draft = draft.slice(0, significant) + draft.slice(significant + 1);
    }
  }
  // Leading zeros go here too, so the caret stays on the digit just typed when one disappears to its left.
  const trimmed = trimNumberFieldLeadingZeros(draft, significant);
  significant = Math.max(0, significant - (draft.length - trimmed.length));
  draft = trimmed;
  const text = groupNumberFieldDraft(draft);
  return { draft, text, caret: caretAfterSignificant(text, significant) };
}

export type NumberFieldDescriptor = Readonly<{
  value: NumberFieldValue;
  min: number;
  max: number;
  step?: number;
  /**
   * How far one −/+ press, accessibility increment/decrement or arrow key moves the value; typed values still snap to
   * `step`. Omitted: the stepper moves by `step` (unchanged). 2026-12-18 Utilverse HOME_WIDGETS_DESIGN §9-8: one `step`
   * set both the typed grid and the stepper amount, so a 1,000원 stepper turned a typed 38,500 into 39,000.
   */
  stepperStep?: number;
}>;

// `stepperStep` stays optional here: its absence is what keeps the old next-boundary stepping (stepNumberFieldFrom).
export type ResolvedNumberFieldDescriptor = Omit<NumberFieldDescriptor, "step"> &
  Readonly<{ step: number }>;

/**
 * `stepperStep` must land on the `step` grid (a whole multiple of `step`, compared at the grid's decimal precision);
 * otherwise a press would leave the grid typed values snap to.
 */
function validateStepperStep(stepperStep: number, config: NumericRangeConfig): void {
  assertFiniteNumber(stepperStep, "stepperStep");
  const step = config.step ?? numericRangeDefaults.step;
  if (stepperStep <= 0) throw new RangeError("stepperStep must be greater than 0");
  const multiple = Math.round(stepperStep / step);
  const decimals = Math.max(decimalPrecision(step), decimalPrecision(stepperStep));
  if (multiple < 1 || Math.abs(multiple * step - stepperStep) > 10 ** -(decimals + 1)) {
    throw new RangeError("stepperStep must be a whole multiple of step");
  }
}

/**
 * A value outside the range is not an error here: `max` can fall under a value the product still holds (a sheet that
 * clears its item while closing), and throwing closed the whole screen (2026-12-24 Utilverse). The value stays as given,
 * so the screen and the product's state agree, until the person types or steps (`isNumberFieldValueOutOfRange`).
 */
export function validateNumberFieldDescriptor(descriptor: NumberFieldDescriptor): void {
  validateNumericRangeConfig(descriptor);
  if (descriptor.stepperStep !== undefined) validateStepperStep(descriptor.stepperStep, descriptor);
  if (descriptor.value !== null) assertFiniteNumber(descriptor.value, "value");
}

export function isNumberFieldValueOutOfRange({ value, min, max }: NumberFieldDescriptor): boolean {
  return value !== null && (value < min || value > max);
}

export function resolveNumberFieldDescriptor(
  descriptor: NumberFieldDescriptor,
): ResolvedNumberFieldDescriptor {
  validateNumberFieldDescriptor(descriptor);
  return { ...descriptor, step: descriptor.step ?? numericRangeDefaults.step };
}

export type NumberFieldStepperState = Readonly<{
  incrementDisabled: boolean;
  decrementDisabled: boolean;
}>;

/** Empty has no boundary yet, so neither direction is disabled; a value outside the range keeps the one that leads back. */
export function resolveNumberFieldStepperState(
  descriptor: NumberFieldDescriptor,
): NumberFieldStepperState {
  validateNumberFieldDescriptor(descriptor);
  if (descriptor.value === null) {
    return { incrementDisabled: false, decrementDisabled: false };
  }
  return {
    incrementDisabled: descriptor.value >= descriptor.max,
    decrementDisabled: descriptor.value <= descriptor.min,
  };
}

/** Resolve stepper availability from the visible draft, falling back safely. */
export function resolveNumberFieldInputStepperState(
  input: string,
  descriptor: NumberFieldDescriptor,
): NumberFieldStepperState {
  validateNumberFieldDescriptor(descriptor);
  const parsed = parseNumberFieldInput(input);
  if (parsed === undefined) return resolveNumberFieldStepperState(descriptor);
  if (parsed === null) {
    return resolveNumberFieldStepperState({ ...descriptor, value: null });
  }
  return resolveNumberFieldStepperState({ ...descriptor, value: parsed });
}

/**
 * Stepping from empty treats the field as 0 (an HTML number input's stepUp/stepDown rule), then clamps into the range:
 * + on an empty 0–100 field is 1, and a field whose range excludes 0 starts at its nearest end. Landing on `min`/`max`
 * instead (the old rule, after React Aria) sent a score field with min −100,000 to −100,000 on its first + and spent
 * the first press of every min-0 field on 0 (2026-12-19 Utilverse QA round 27).
 */
const EMPTY_STEP_ORIGIN = 0;

export function stepNumberFieldValue(
  descriptor: NumberFieldDescriptor,
  direction: "increment" | "decrement",
): number {
  validateNumberFieldDescriptor(descriptor);
  return stepNumberFieldFrom(descriptor.value ?? EMPTY_STEP_ORIGIN, descriptor, direction);
}

/**
 * Without `stepperStep` a press moves to the next `step` boundary (as before). With it the press adds the amount and
 * snaps the sum to `step`: 38,500 + 1,000 is 39,500, not 40,000 — not changing what was typed is why the prop exists.
 */
function stepNumberFieldFrom(value: number, descriptor: NumberFieldDescriptor, direction: "increment" | "decrement"): number {
  if (descriptor.stepperStep === undefined) return stepNumericValue(value, descriptor, direction);
  const delta = direction === "increment" ? descriptor.stepperStep : -descriptor.stepperStep;
  return snapToStep(value + delta, descriptor);
}

/**
 * Resolves a step action from the editable draft without first snapping and
 * then stepping a second time. Off-grid drafts move to the next valid boundary
 * in the requested direction; invalid drafts fall back to the committed model.
 */
export function stepNumberFieldInput(
  input: string,
  descriptor: NumberFieldDescriptor,
  direction: "increment" | "decrement",
): number {
  validateNumberFieldDescriptor(descriptor);
  const parsed = parseNumberFieldInput(input);
  if (parsed === undefined) return stepNumberFieldValue(descriptor, direction);
  if (parsed === null) {
    return stepNumberFieldValue({ ...descriptor, value: null }, direction);
  }
  return stepNumberFieldFrom(parsed, descriptor, direction);
}

export type NumberFieldSize = "medium" | "large";

/**
 * Reuses the Field frame (`fieldFrameContract`) and form support copy
 * (`formSupportContract`) verbatim — a second field frame would drift from
 * Field the first time either one's border or height changes.
 */
/** Milliseconds before the next repeat of a held stepper; `repeat` counts the repeats already made. */
export function resolveNumberFieldHoldInterval(repeat: number): number {
  const { interval, fastestInterval, acceleration } = numberFieldRecipe.stepper.hold;
  return Math.max(fastestInterval, interval - Math.max(0, repeat) * acceleration);
}

export const numberFieldRecipe = {
  slots: [
    "root",
    "frame",
    "input",
    "decrement",
    "increment",
    "description",
    "error",
  ] as const,
  defaults: { size: "medium", grouping: "none", stepperVisibility: "visible" },
  frame: fieldFrameContract,
  support: formSupportContract,
  /**
   * `stepperVisibility="hidden"` (2026-12-13 Utilverse QA: an amount of 38,500원 is typed, never stepped by 1): without
   * the steppers the value is no longer centred between two buttons, so it reads like a TextField — start-aligned
   * with the field frame's inset. Arrow keys (Web) and the increment/decrement accessibility actions still step.
   */
  stepperless: { paddingHorizontal: fieldFrameContract.paddingHorizontal, textAlign: "start" },
  sizes: {
    // The value is centered between the steppers, so this inset only matters when the field is narrow; the field
    // frame's 16 consumed the whole value slot inside a 128px DurationField part (2026-10-17 review).
    medium: {
      minHeight: fieldFrameContract.minHeight,
      paddingHorizontal: spacing.xxs,
      textVariant: "bodyLarge",
      stepperDiameter: control.minTouchTarget,
    },
    large: {
      minHeight: control.buttonHeight.large,
      paddingHorizontal: spacing.xs,
      textVariant: "bodyLarge",
      stepperDiameter: control.minTouchTarget,
    },
  },
  value: {
    color: semanticColors.content.body,
    numericVariant: "tabular",
  },
  stepper: {
    color: semanticColors.content.secondary,
    minTarget: control.minTouchTarget,
    /** The frame is `surface`, so a press needs its own fill to be seen at all. */
    pressedBackground: semanticColors.interaction.pressed,
    /**
     * Holding a stepper repeats it: after `delay` one step every `interval`, `acceleration` ms sooner each time down to
     * `fastestInterval` (`resolveNumberFieldHoldInterval`).
     */
    hold: { delay: 400, interval: 100, fastestInterval: 50, acceleration: 10 },
  },
  states: {
    focus: focusIndicatorContract,
    invalidBorder: semanticColors.border.danger,
    disabledOpacity: opacity.disabled,
  },
} as const satisfies {
  slots: readonly [
    "root",
    "frame",
    "input",
    "decrement",
    "increment",
    "description",
    "error",
  ];
  defaults: { size: NumberFieldSize; grouping: NumberFieldGrouping; stepperVisibility: NumberFieldStepperVisibility };
  frame: typeof fieldFrameContract;
  support: typeof formSupportContract;
  stepperless: { paddingHorizontal: number; textAlign: "start" };
  sizes: Record<
    NumberFieldSize,
    {
      minHeight: number;
      paddingHorizontal: number;
      textVariant: TextVariant;
      stepperDiameter: number;
    }
  >;
  value: { color: ColorReference; numericVariant: "tabular" };
  stepper: { color: ColorReference; minTarget: number; pressedBackground: ColorReference; hold: { delay: number; interval: number; fastestInterval: number; acceleration: number }; };
  states: {
    focus: typeof focusIndicatorContract;
    invalidBorder: ColorReference;
    disabledOpacity: number;
  };
};

/**
 * Held-repeat on the stepper buttons is deliberately not part of this
 * contract: no product using NumberField has measured demand for press-and-
 * hold, and adding it now would mean guessing at a repeat-rate/acceleration
 * curve nobody has validated. A single activation per press only.
 */
export const numberFieldBehavior = {
  controlled: ["value", "defaultValue", "onValueChange"],
  events: ["onDraftValidityChange"],
  stateAxes: {
    availability: ["enabled", "disabled", "readOnly"],
    value: ["empty", "filled"],
    validation: ["valid", "invalid"],
  },
  web: {
    roles: ["spinbutton"],
    keyboard: ["Tab", "ArrowUp", "ArrowDown"],
    focus: "native",
  },
  native: {
    roles: ["text", "button"],
    states: ["disabled"],
    actions: ["focus", "setText", "increment", "decrement"],
  },
  scenarios: [
    "value-and-range-are-independent-controlled-inputs",
    "stepper-buttons-disable-at-min-and-max",
    "empty-disables-neither-stepper-direction",
    "keyboard-arrow-up-down-step-like-the-stepper-buttons",
    "invalid-is-a-numberfield-only-axis-independent-of-range",
    "text-that-reports-no-value-is-signalled-to-the-owner",
    "holding-a-stepper-repeats-the-same-step-and-stops-on-release-or-at-the-bound",
  ],
} as const satisfies BehaviorContract;
