import type { ColorReference } from "./color-references.js";
import type { BehaviorContract } from "./behaviors.js";
import { focusIndicatorContract, thumbContract } from "./component-contracts.js";
import { control, opacity, spacing, type TextVariant } from "./foundations.js";
import {
  assertFiniteNumber,
  clampToRange,
  numericRangeDefaults,
  snapToStep,
  stepNumericValue,
  validateNumericRangeConfig,
  type NumericRangeConfig,
} from "./number-field.js";
import { semanticColors } from "./semantic-colors.js";

/**
 * Slider always has a value — there is no `empty` axis to model, unlike a
 * NumberField that can start unset. Range selection (two handles) is out of
 * scope until a real product needs it; adding it speculatively would mean
 * guessing at a value-pair contract nobody has validated.
 */
export type SliderDescriptor = Readonly<{
  /** Visible or accessibility label; announced before the value. */
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /**
   * Product-formatted copy overriding the raw numeric announcement, e.g.
   * "75점" or ".357". Slider never formats numbers itself.
   */
  valueText?: string;
}>;

export type ResolvedSliderDescriptor = Omit<SliderDescriptor, "step"> &
  Readonly<{ step: number }>;

function assertNonEmptyCopy(value: string, field: string): void {
  if (value.trim().length === 0) {
    throw new TypeError(`Slider ${field} must not be empty`);
  }
}

export function validateSliderDescriptor(descriptor: SliderDescriptor): void {
  assertNonEmptyCopy(descriptor.label, "label");
  validateNumericRangeConfig(descriptor);
  // Outside the range is drawn, as NumberField (validateNumberFieldDescriptor): the text shows the value as given.
  assertFiniteNumber(descriptor.value, "value");
  if (descriptor.valueText !== undefined) {
    assertNonEmptyCopy(descriptor.valueText, "valueText");
  }
}

export function resolveSliderDescriptor(
  descriptor: SliderDescriptor,
): ResolvedSliderDescriptor {
  validateSliderDescriptor(descriptor);
  return { ...descriptor, step: descriptor.step ?? numericRangeDefaults.step };
}

/** 0..1 position of `value` between `min` and `max`, for track fill — not a display string. Outside the range: its nearer end. */
export function resolveSliderFillFraction(descriptor: SliderDescriptor): number {
  validateSliderDescriptor(descriptor);
  const span = descriptor.max - descriptor.min;
  // One selectable number: the handle rests at the start, where a native range input puts it.
  return span === 0 ? 0 : (clampToRange(descriptor.value, descriptor) - descriptor.min) / span;
}

/**
 * Snaps user-originated input with NumberField's min-origin range math while
 * preserving Slider's exact endpoints. Public controlled values may be
 * off-grid; they remain untouched until a user interaction proposes a value.
 */
export function resolveSliderValue(
  descriptor: SliderDescriptor,
  candidate: number,
): number {
  validateSliderDescriptor(descriptor);
  assertFiniteNumber(candidate, "candidate");
  if (candidate <= descriptor.min) return descriptor.min;
  if (candidate >= descriptor.max) return descriptor.max;
  return snapToStep(candidate, descriptor);
}

export type SliderDirection = "ltr" | "rtl";

/**
 * Maps a pointer/touch offset to a min-origin step. RTL mirrors the physical
 * track while preserving the logical meaning of increment/decrement.
 */
export function resolveSliderValueFromOffset(
  descriptor: SliderDescriptor,
  offset: number,
  extent: number,
  direction: SliderDirection,
): number {
  validateSliderDescriptor(descriptor);
  assertFiniteNumber(offset, "offset");
  assertFiniteNumber(extent, "extent");
  if (extent <= 0) throw new RangeError("Slider extent must be greater than 0");
  const physicalFraction = Math.min(1, Math.max(0, offset / extent));
  const logicalFraction = direction === "rtl" ? 1 - physicalFraction : physicalFraction;
  return resolveSliderValue(
    descriptor,
    descriptor.min + logicalFraction * (descriptor.max - descriptor.min),
  );
}

export type SliderStepIntent =
  | "increment"
  | "decrement"
  | "increment-page"
  | "decrement-page"
  | "first"
  | "last";

export const sliderBehaviorDefaults = {
  pageMultiplier: 10,
} as const satisfies Readonly<{ pageMultiplier: number }>;

/**
 * One function for every keyboard/RN step intent so Web arrow/Home/End/
 * PageUp/PageDown and RN increment/decrement actions resolve through the same
 * snap-and-clamp judgment as the stepper itself.
 */
export function getSliderStepTarget(
  descriptor: SliderDescriptor,
  intent: SliderStepIntent,
): number {
  validateSliderDescriptor(descriptor);
  if (intent === "first") return descriptor.min;
  if (intent === "last") return descriptor.max;
  const step = descriptor.step ?? numericRangeDefaults.step;
  const config: NumericRangeConfig = { min: descriptor.min, max: descriptor.max, step };
  if (intent === "increment" || intent === "decrement") {
    return stepNumericValue(descriptor.value, config, intent);
  }
  const direction = intent === "increment-page" ? 1 : -1;
  return resolveSliderValue(
    descriptor,
    descriptor.value + direction * step * sliderBehaviorDefaults.pageMultiplier,
  );
}

export type SliderSize = "medium";

export const sliderRecipe = {
  slots: ["root", "track", "filledTrack", "thumb", "label", "valueLabel"] as const,
  defaults: { size: "medium" },
  sizes: {
    medium: {
      trackHeight: 4,
      thumbDiameter: 20,
      hitTarget: control.minTouchTarget,
      labelVariant: "body",
      valueLabelVariant: "label",
    },
  },
  colors: {
    trackFilled: semanticColors.content.brand,
    // One solid layer (2026-12-23). The track was a near-page fill inside a text-strength outline, two lines for one rail.
    trackUnfilled: semanticColors.border.control,
    trackUnfilledBorder: semanticColors.border.control,
    thumb: thumbContract.background,
    thumbBorder: thumbContract.background,
    label: semanticColors.content.body,
    valueLabel: semanticColors.content.secondary,
  },
  states: {
    focus: focusIndicatorContract,
    disabledOpacity: opacity.disabled,
    draggedOpacity: opacity.dragged,
  },
  /** Track and thumb outlines: none, the thumb is lifted by `thumbShadow`. */
  borderWidth: thumbContract.borderWidth,
  thumbShadow: thumbContract.shadow,
  radius: "full",
  /**
   * Header row [label ……… value] and its distance to the track. Added 2026-10-06: Web drew a 16px
   * label–value gap and Native none, so a long label ran into the value on Native.
   */
  header: { gap: spacing.md, trackGap: spacing.xs },
} as const satisfies {
  slots: readonly ["root", "track", "filledTrack", "thumb", "label", "valueLabel"];
  defaults: { size: SliderSize };
  sizes: Record<
    SliderSize,
    {
      trackHeight: number;
      thumbDiameter: number;
      hitTarget: number;
      labelVariant: TextVariant;
      valueLabelVariant: TextVariant;
    }
  >;
  colors: {
    trackFilled: ColorReference;
    trackUnfilled: ColorReference;
    trackUnfilledBorder: ColorReference;
    thumb: ColorReference;
    thumbBorder: ColorReference;
    label: ColorReference;
    valueLabel: ColorReference;
  };
  states: {
    focus: typeof focusIndicatorContract;
    disabledOpacity: number;
    draggedOpacity: number;
  };
  borderWidth: number;
  thumbShadow: typeof thumbContract.shadow;
  header: { gap: number; trackGap: number };
  radius: "full";
};

export const sliderBehavior = {
  controlled: ["value", "defaultValue", "onValueChange"],
  events: ["onValueChangeEnd"],
  defaults: sliderBehaviorDefaults,
  stateAxes: {
    interaction: ["idle", "hover", "focusVisible", "pressed", "dragged"],
    availability: ["enabled", "disabled"],
  },
  web: {
    roles: ["slider"],
    keyboard: [
      "Tab",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "PageUp",
      "PageDown",
    ],
    focus: "native",
  },
  native: {
    roles: ["adjustable"],
    states: ["disabled"],
    actions: ["increment", "decrement"],
  },
  scenarios: [
    "label-then-value-then-range-announcement-order",
    "arrow-keys-step-by-one-increment",
    "page-keys-step-by-the-page-multiplier",
    "home-and-end-jump-to-min-and-max",
    "rtl-mirrors-the-track-without-reversing-logical-increment-actions",
    "continuous-change-and-interaction-end-are-separate-events",
    "non-divisible-ranges-preserve-exact-min-and-max-endpoints",
    "native-disable-during-drag-finishes-once-and-ignores-later-moves",
    "value-is-always-present-no-empty-state",
    "fill-color-is-never-the-only-value-cue",
    "range-two-handle-selection-is-out-of-scope-until-a-real-product-need-exists",
  ],
} as const satisfies BehaviorContract;
