import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, View } from "react-native";
import { ratingRecipe, resolveRating, resolveRatingSize } from "@hjmds/design-contracts/reference-controls";
import { control, spacing } from "@hjmds/design-contracts/foundations";
import StarIcon from "lucide-react-native/icons/star";
import { Text } from "./primitives.js";
import { Button } from "./actions.js";
import { useHjmNativeTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { fieldActionOverhang } from "./internal/field-frame.js";
function Star({ fraction, size }) {
    const { colors } = useHjmNativeTheme();
    return _jsxs(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "relative" }, children: [_jsx(LucideGlyph, { icon: StarIcon, size: size, color: colors.contentBrand }), _jsx(View, { style: { position: "absolute", left: 0, top: 0, bottom: 0, width: `${fraction * 100}%`, overflow: "hidden" }, children: _jsx(LucideGlyph, { icon: StarIcon, size: size, color: colors.contentBrand, fill: colors.contentBrand }) })] });
}
export function Rating(props) {
    const { label, value, readOnly = false, disabled = false, getValueLabel, clearLabel, valueLabelVisibility = ratingRecipe.defaults.valueLabelVisibility } = props;
    const { max, fractions, size } = resolveRating(props);
    const metrics = resolveRatingSize(size);
    const { environment } = useHjmNativeTheme();
    const valueLabel = getValueLabel(value);
    if (!valueLabel.trim() || (clearLabel !== undefined && !clearLabel.trim()))
        throw new TypeError("Rating text must not be empty");
    const showValue = valueLabelVisibility === "visible";
    const row = { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: metrics.gap, direction: environment.direction };
    if (readOnly)
        return _jsxs(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: `${label}: ${valueLabel}`, style: row, children: [fractions.map((fraction, index) => _jsx(Star, { fraction: fraction, size: metrics.star }, index)), showValue ? _jsx(Text, { accessible: false, variant: metrics.valueTextVariant, children: valueLabel }) : null] });
    // The same bare stars as the read-only row: an outline around each read as five boxes (2026-12-23 iOS captures). The 44
    // targets touch, which spaces the stars, and the first star starts under the label.
    return _jsxs(View, { style: { gap: spacing.xs }, children: [_jsx(Text, { variant: "label", children: label }), _jsx(View, { accessibilityRole: "radiogroup", accessibilityLabel: label, style: { ...row, gap: 0, marginStart: -fieldActionOverhang(control.minTouchTarget, metrics.star) }, children: Array.from({ length: max }, (_, index) => {
                    const score = index + 1;
                    const optionLabel = getValueLabel(score);
                    if (!optionLabel.trim())
                        throw new TypeError("Rating option text must not be empty");
                    return _jsx(Pressable, { accessibilityRole: "radio", accessibilityLabel: optionLabel, accessibilityState: { checked: value === score, disabled }, disabled: disabled, onPress: () => { if (!disabled)
                            props.onValueChange?.(score); }, style: ({ pressed }) => ({ minWidth: control.minTouchTarget, minHeight: control.minTouchTarget, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }), children: _jsx(Star, { fraction: fractions[index], size: metrics.star }) }, score);
                }) }), showValue ? _jsx(Text, { accessibilityLiveRegion: "polite", children: valueLabel }) : null, clearLabel ? _jsx(Button, { tone: "ghost", layoutStyle: { alignSelf: "flex-start" }, disabled: disabled || value === null, onPress: () => props.onValueChange?.(null), children: clearLabel }) : null] });
}
//# sourceMappingURL=rating.js.map