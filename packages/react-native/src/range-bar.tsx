import { rangeBarRecipe, resolveRangeBar, type RangeBarDescriptor } from "@hjmds/design-contracts/components/range-bar";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { View } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";

export type { RangeBarDomain } from "@hjmds/design-contracts/components/range-bar";
export type RangeBarProps = RangeBarDescriptor & Readonly<{ layoutStyle?: HjmCompositionStyleProp }>;

/** One row's low to high on a scale shared with other rows. Names, values and icons stand beside it in the product's row. */
export function RangeBar({ label, domain, low, high, marker, layoutStyle }: RangeBarProps) {
  const recipe = rangeBarRecipe;
  const theme = useHjmNativeTheme();
  const range = resolveRangeBar({ label, domain, low, high, marker });
  const color = (reference: Parameters<typeof resolveColorReference>[0]) => resolveColorReference(reference, theme.palette);
  const radius = theme.tokens.radius[recipe.radius];
  const barTop = (recipe.marker.size - recipe.height) / 2;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[{ height: recipe.marker.size, direction: theme.environment.direction }, layoutStyle]}>
      <View style={{ position: "absolute", top: 0, bottom: 0, start: recipe.inset, end: recipe.inset }}>
        <View testID="hjm-range-bar-line" style={{ position: "absolute", top: (recipe.marker.size - recipe.line.width) / 2, start: 0, end: 0, height: recipe.line.width, backgroundColor: color(recipe.line.color) }} />
        {/* The outer box spans the values and may have no width; the inner one adds the round ends by reaching past it. */}
        <View testID="hjm-range-bar-span" style={{ position: "absolute", top: barTop, height: recipe.height, start: `${range.low * 100}%`, end: `${(1 - range.high) * 100}%` }}>
          <View testID="hjm-range-bar-fill" style={{ position: "absolute", top: 0, bottom: 0, start: -recipe.cap, end: -recipe.cap, borderRadius: radius, backgroundColor: color(recipe.fill) }} />
        </View>
        {range.marker === null ? null : (
          <View testID="hjm-range-bar-marker" style={{ position: "absolute", top: 0, width: 0, height: recipe.marker.size, start: `${range.marker * 100}%` }}>
            <View style={{ position: "absolute", top: 0, start: -recipe.marker.size / 2, width: recipe.marker.size, height: recipe.marker.size, borderRadius: radius,
              borderWidth: recipe.marker.border, borderColor: color(recipe.marker.ink), backgroundColor: color(recipe.marker.ground) }} />
          </View>
        )}
      </View>
    </View>
  );
}
