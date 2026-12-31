import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { rangeBarRecipe, resolveRangeBar } from "@hjmds/design-contracts/components/range-bar";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { View } from "react-native";
import { useHjmNativeTheme } from "./provider.js";
/** One row's low to high on a scale shared with other rows. Names, values and icons stand beside it in the product's row. */
export function RangeBar({ label, domain, low, high, marker, layoutStyle }) {
    const recipe = rangeBarRecipe;
    const theme = useHjmNativeTheme();
    const range = resolveRangeBar({ label, domain, low, high, marker });
    const color = (reference) => resolveColorReference(reference, theme.palette);
    const radius = theme.tokens.radius[recipe.radius];
    const barTop = (recipe.marker.size - recipe.height) / 2;
    return (_jsx(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: label, style: [{ height: recipe.marker.size, direction: theme.environment.direction }, layoutStyle], children: _jsxs(View, { style: { position: "absolute", top: 0, bottom: 0, start: recipe.inset, end: recipe.inset }, children: [_jsx(View, { testID: "hjm-range-bar-line", style: { position: "absolute", top: (recipe.marker.size - recipe.line.width) / 2, start: 0, end: 0, height: recipe.line.width, backgroundColor: color(recipe.line.color) } }), _jsx(View, { testID: "hjm-range-bar-span", style: { position: "absolute", top: barTop, height: recipe.height, start: `${range.low * 100}%`, end: `${(1 - range.high) * 100}%` }, children: _jsx(View, { testID: "hjm-range-bar-fill", style: { position: "absolute", top: 0, bottom: 0, start: -recipe.cap, end: -recipe.cap, borderRadius: radius, backgroundColor: color(recipe.fill) } }) }), range.marker === null ? null : (_jsx(View, { testID: "hjm-range-bar-marker", style: { position: "absolute", top: 0, width: 0, height: recipe.marker.size, start: `${range.marker * 100}%` }, children: _jsx(View, { style: { position: "absolute", top: 0, start: -recipe.marker.size / 2, width: recipe.marker.size, height: recipe.marker.size, borderRadius: radius,
                            borderWidth: recipe.marker.border, borderColor: color(recipe.marker.ink), backgroundColor: color(recipe.marker.ground) } }) }))] }) }));
}
//# sourceMappingURL=range-bar.js.map