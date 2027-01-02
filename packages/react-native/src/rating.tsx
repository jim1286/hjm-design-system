import { Pressable, View } from "react-native";
import { ratingRecipe, resolveRating, resolveRatingSize, type RatingDescriptor, type RatingSize, type RatingValueLabelVisibility } from "@hjmds/design-contracts/reference-controls";
import { control, spacing } from "@hjmds/design-contracts/foundations";
import StarIcon from "lucide-react-native/icons/star";
import { Text } from "./primitives.js";
import { Button } from "./actions.js";
import { useHjmNativeTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { FieldLabel, fieldActionOverhang } from "./internal/field-frame.js";
export type { RatingSize, RatingValueLabelVisibility };
export type RatingProps = Omit<RatingDescriptor, "size"> & Readonly<{
  getValueLabel: (value: number | null) => string; disabled?: boolean; clearLabel?: string;
  /**
   * `hidden`: no value text beside (read-only) or under (input) the stars, for a row or screen that already shows the
   * score. The accessible name still carries it (`label: value`; an input's radios announce their own scores).
   */
  valueLabelVisibility?: RatingValueLabelVisibility;
}> &
  (Readonly<{ readOnly: true; onValueChange?: never; /** `small`: the 14pt row size. Read-only only. */ size?: RatingSize }> |
    Readonly<{ readOnly?: false; onValueChange: (value: number | null) => void; size?: "medium" }>);
function Star({ fraction, size }: { fraction: number; size: number }) {
  const { colors } = useHjmNativeTheme();
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "relative" }}>
    <LucideGlyph icon={StarIcon} size={size} color={colors.contentBrand} />
    {/* The filled star is clipped to the score fraction over the outline. */}
    <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fraction * 100}%`, overflow: "hidden" }}><LucideGlyph icon={StarIcon} size={size} color={colors.contentBrand} fill={colors.contentBrand} /></View>
  </View>;
}
export function Rating(props: RatingProps) {
  const { label, value, readOnly = false, disabled = false, getValueLabel, clearLabel, valueLabelVisibility = ratingRecipe.defaults.valueLabelVisibility } = props;
  const { max, fractions, size } = resolveRating(props);
  const metrics = resolveRatingSize(size);
  const { environment } = useHjmNativeTheme();
  const valueLabel = getValueLabel(value);
  if (!valueLabel.trim() || (clearLabel !== undefined && !clearLabel.trim())) throw new TypeError("Rating text must not be empty");
  const showValue = valueLabelVisibility === "visible";
  const row = { alignItems: "center" as const, flexDirection: "row" as const, flexWrap: "wrap" as const, gap: metrics.gap, direction: environment.direction };
  if (readOnly) return <View accessible accessibilityRole="image" accessibilityLabel={`${label}: ${valueLabel}`} style={row}>
    {fractions.map((fraction, index) => <Star key={index} fraction={fraction} size={metrics.star} />)}
    {showValue ? <Text accessible={false} variant={metrics.valueTextVariant}>{valueLabel}</Text> : null}
  </View>;
  // The same bare stars as the read-only row: an outline around each read as five boxes (2026-12-23 iOS captures). The 44
  // targets touch, which spaces the stars, and the first star starts under the label.
  return <View style={{ gap: spacing.xs }}><FieldLabel>{label}</FieldLabel><View accessibilityRole="radiogroup" accessibilityLabel={label}
    style={{ ...row, gap: 0, marginStart: -fieldActionOverhang(control.minTouchTarget, metrics.star) }}>
    {Array.from({ length: max }, (_, index) => {
      const score = index + 1; const optionLabel = getValueLabel(score);
      if (!optionLabel.trim()) throw new TypeError("Rating option text must not be empty");
      return <Pressable key={score} accessibilityRole="radio" accessibilityLabel={optionLabel} accessibilityState={{ checked: value === score, disabled }} disabled={disabled}
        onPress={() => { if (!disabled) props.onValueChange?.(score); }}
        style={({ pressed }) => ({ minWidth: control.minTouchTarget, minHeight: control.minTouchTarget, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.5 : pressed ? 0.7 : 1 })}><Star fraction={fractions[index]!} size={metrics.star} /></Pressable>;
    })}
  </View>{showValue ? <Text accessibilityLiveRegion="polite">{valueLabel}</Text> : null}{clearLabel ? <Button tone="ghost" layoutStyle={{ alignSelf: "flex-start" }} disabled={disabled || value === null} onPress={() => props.onValueChange?.(null)}>{clearLabel}</Button> : null}</View>;
}
