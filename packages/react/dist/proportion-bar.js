"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { proportionBarRecipe, resolveProportionBar } from "@hjmds/design-contracts/components/proportion-bar";
import { ChartLegend } from "./chart.js";
import { classNames } from "./internal.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Text } from "./layout.js";
import { useHjmTheme } from "./provider.js";
/** One total split into named parts. The whole component is one image to assistive tech, named by all its parts. */
export function ProportionBar({ label, segments, emptyLabel, size = proportionBarRecipe.defaults.size, legend = "inline", outlined = false, renderContent, className, layoutStyle }) {
    const { environment, palette } = useHjmTheme();
    const bar = resolveProportionBar({ label, segments, emptyLabel }, environment.theme, palette.theme);
    const edge = bar.empty ? { color: proportionBarRecipe.empty.border, width: proportionBarRecipe.empty.borderWidth } : outlined ? proportionBarRecipe.outline : null;
    return (_jsxs("div", { role: "img", "aria-label": bar.accessibilityLabel, className: classNames("hjm-proportion-bar", className), style: { gap: proportionBarRecipe.legendGap, ...layoutStyle }, children: [_jsx("div", { className: "hjm-proportion-bar__track", "data-empty": bar.empty || undefined, style: {
                    blockSize: proportionBarRecipe.heights[size], gap: proportionBarRecipe.gap, borderRadius: `var(--hjm-radius-${proportionBarRecipe.radius})`,
                    ...(edge ? { border: `${edge.width}px solid ${colorReferenceCss(edge.color)}` } : {}),
                }, children: bar.drawn.map((segment) => (_jsx("span", { className: "hjm-proportion-bar__segment", style: { flexGrow: segment.share, minInlineSize: proportionBarRecipe.minSegmentWidth, background: segment.color, color: segment.contentColor }, children: size === "large" && renderContent ? (_jsx("span", { className: "hjm-proportion-bar__content", children: renderContent(segments.find(({ id }) => id === segment.id), { color: segment.contentColor, size: proportionBarRecipe.content.size }) })) : null }, segment.id))) }), bar.empty
                ? _jsx(Text, { variant: proportionBarRecipe.empty.textVariant, color: colorReferenceCss(proportionBarRecipe.empty.text), children: emptyLabel })
                : legend === "inline"
                    ? _jsx(ChartLegend, { layout: "inline", items: bar.segments.map((segment) => ({ id: segment.id, label: segment.label, color: segment.color, value: segment.valueText, ...(outlined ? { outlineColor: colorReferenceCss(proportionBarRecipe.outline.color) } : {}) })) })
                    : null] }));
}
//# sourceMappingURL=proportion-bar.js.map