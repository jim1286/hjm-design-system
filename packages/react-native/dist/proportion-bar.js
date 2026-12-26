import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { proportionBarRecipe, resolveProportionBar } from "@hjmds/design-contracts/components/proportion-bar";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useRef } from "react";
import { View } from "react-native";
import { ChartLegend } from "./chart.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
/** One total split into named parts. The whole component is one image to assistive tech, named by all its parts. */
export function ProportionBar({ label, segments, emptyLabel, size = proportionBarRecipe.defaults.size, legend = "inline", outlined = false, renderContent, layoutStyle }) {
    const theme = useHjmNativeTheme();
    const bar = resolveProportionBar({ label, segments, emptyLabel }, theme.environment.theme, theme.colors);
    const height = proportionBarRecipe.heights[size];
    const radius = theme.tokens.radius[proportionBarRecipe.radius];
    const edge = bar.empty ? { color: proportionBarRecipe.empty.border, width: proportionBarRecipe.empty.borderWidth } : outlined ? proportionBarRecipe.outline : null;
    // The swatch needs the same line, or a white part disappears from the legend.
    const swatchOutline = outlined ? { outlineColor: resolveColorReference(proportionBarRecipe.outline.color, theme.palette) } : {};
    return (_jsxs(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: bar.accessibilityLabel, style: [{ gap: proportionBarRecipe.legendGap }, layoutStyle], children: [_jsx(View, { style: { height, borderRadius: radius, overflow: "hidden", direction: theme.environment.direction, flexDirection: "row", gap: proportionBarRecipe.gap,
                    ...(edge ? { borderWidth: edge.width, borderColor: resolveColorReference(edge.color, theme.palette) } : {}) }, children: bar.drawn.map((segment) => (_jsx(Segment, { share: segment.share, color: segment.color, children: size === "large" && renderContent
                        ? renderContent(segments.find(({ id }) => id === segment.id), { color: segment.contentColor, size: proportionBarRecipe.content.size })
                        : null }, segment.id))) }), bar.empty
                ? _jsx(Text, { variant: proportionBarRecipe.empty.textVariant, color: resolveColorReference(proportionBarRecipe.empty.text, theme.palette), children: emptyLabel })
                : legend === "inline"
                    ? _jsx(ChartLegend, { layout: "inline", items: bar.segments.map((segment) => ({ id: segment.id, label: segment.label, color: segment.color, value: segment.valueText, ...swatchOutline })) })
                    : null] }));
}
function Segment({ share, color, children }) {
    // Read before the first paint: from onLayout alone the glyphs came in after the bar (2026-12-23).
    const segmentRef = useRef(null);
    const { width: measuredWidth, onWidthLayout } = useContainerWidth(segmentRef, undefined);
    const width = measuredWidth ?? 0;
    return (_jsx(View, { ...(children == null ? {} : { ref: segmentRef, onLayout: (event) => onWidthLayout(event.nativeEvent.layout.width) }), style: { flexGrow: share, flexShrink: 1, flexBasis: 0, minWidth: proportionBarRecipe.minSegmentWidth, backgroundColor: color, alignItems: "center", justifyContent: "center" }, children: width >= proportionBarRecipe.content.minSegmentWidth ? children : null }));
}
//# sourceMappingURL=proportion-bar.js.map