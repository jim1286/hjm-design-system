import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { colorPickerRecipe } from "@hjmds/design-contracts/components/color-picker";
/**
 * Handle over a painted colour (ColorPicker area and bars): white ring for dark colours, dark outline for light ones.
 * The shadow stands outside the clipped fill: iOS drops the shadow of a clipping view, so a white handle on a white bar
 * could not be seen (2026-12-24).
 */
export function ColorThumb({ diameter, border, ring = colorPickerRecipe.thumb.ring, style, children }) {
    const { outlineColor, outlineWidth } = colorPickerRecipe.thumb;
    const round = { borderRadius: diameter / 2 + outlineWidth };
    return _jsxs(View, { pointerEvents: "none", style: { position: "absolute", width: diameter, height: diameter, ...round, backgroundColor: ring,
            elevation: 2, shadowColor: "#000000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.3, shadowRadius: 2, ...style }, children: [_jsx(View, { style: { position: "absolute", top: -outlineWidth, left: -outlineWidth, right: -outlineWidth, bottom: -outlineWidth, ...round, borderWidth: outlineWidth, borderColor: outlineColor } }), _jsx(View, { style: { flex: 1, ...round, borderWidth: border, borderColor: ring, overflow: "hidden" }, children: children })] });
}
/** Line inside the rim of a colour surface, drawn over its fill. `radius` is the surface's own. */
export function ColorEdge({ color, radius }) {
    return _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, borderWidth: colorPickerRecipe.edge.width, borderColor: color } });
}
//# sourceMappingURL=color-thumb.js.map