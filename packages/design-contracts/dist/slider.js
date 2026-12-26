import { focusIndicatorContract, thumbContract } from "./component-contracts.js";
import { control, opacity, spacing } from "./foundations.js";
import { assertFiniteNumber, clampToRange, numericRangeDefaults, snapToStep, stepNumericValue, validateNumericRangeConfig, } from "./number-field.js";
import { semanticColors } from "./semantic-colors.js";
function assertNonEmptyCopy(value, field) {
    if (value.trim().length === 0) {
        throw new TypeError(`Slider ${field} must not be empty`);
    }
}
export function validateSliderDescriptor(descriptor) {
    assertNonEmptyCopy(descriptor.label, "label");
    validateNumericRangeConfig(descriptor);
    // Outside the range is drawn, as NumberField (validateNumberFieldDescriptor): the text shows the value as given.
    assertFiniteNumber(descriptor.value, "value");
    if (descriptor.valueText !== undefined) {
        assertNonEmptyCopy(descriptor.valueText, "valueText");
    }
}
export function resolveSliderDescriptor(descriptor) {
    validateSliderDescriptor(descriptor);
    return { ...descriptor, step: descriptor.step ?? numericRangeDefaults.step };
}
/** 0..1 position of `value` between `min` and `max`, for track fill — not a display string. Outside the range: its nearer end. */
export function resolveSliderFillFraction(descriptor) {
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
export function resolveSliderValue(descriptor, candidate) {
    validateSliderDescriptor(descriptor);
    assertFiniteNumber(candidate, "candidate");
    if (candidate <= descriptor.min)
        return descriptor.min;
    if (candidate >= descriptor.max)
        return descriptor.max;
    return snapToStep(candidate, descriptor);
}
/**
 * Maps a pointer/touch offset to a min-origin step. RTL mirrors the physical
 * track while preserving the logical meaning of increment/decrement.
 */
export function resolveSliderValueFromOffset(descriptor, offset, extent, direction) {
    validateSliderDescriptor(descriptor);
    assertFiniteNumber(offset, "offset");
    assertFiniteNumber(extent, "extent");
    if (extent <= 0)
        throw new RangeError("Slider extent must be greater than 0");
    const physicalFraction = Math.min(1, Math.max(0, offset / extent));
    const logicalFraction = direction === "rtl" ? 1 - physicalFraction : physicalFraction;
    return resolveSliderValue(descriptor, descriptor.min + logicalFraction * (descriptor.max - descriptor.min));
}
export const sliderBehaviorDefaults = {
    pageMultiplier: 10,
};
/**
 * One function for every keyboard/RN step intent so Web arrow/Home/End/
 * PageUp/PageDown and RN increment/decrement actions resolve through the same
 * snap-and-clamp judgment as the stepper itself.
 */
export function getSliderStepTarget(descriptor, intent) {
    validateSliderDescriptor(descriptor);
    if (intent === "first")
        return descriptor.min;
    if (intent === "last")
        return descriptor.max;
    const step = descriptor.step ?? numericRangeDefaults.step;
    const config = { min: descriptor.min, max: descriptor.max, step };
    if (intent === "increment" || intent === "decrement") {
        return stepNumericValue(descriptor.value, config, intent);
    }
    const direction = intent === "increment-page" ? 1 : -1;
    return resolveSliderValue(descriptor, descriptor.value + direction * step * sliderBehaviorDefaults.pageMultiplier);
}
export const sliderRecipe = {
    slots: ["root", "track", "filledTrack", "thumb", "label", "valueLabel"],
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
};
//# sourceMappingURL=slider.js.map